// Agentyr v0.1 — self-hostable agent control tower.
// Zero dependencies: Node 24 built-ins only (node:http, node:sqlite, node:crypto).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-me-please';
if (!process.env.ADMIN_PASSWORD) console.warn('[agentyr] WARNING: ADMIN_PASSWORD not set, using "change-me-please". Set it before exposing this server.');
fs.mkdirSync(path.join(DATA_DIR, 'files'), { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'agentyr.db'));
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS agents(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, handle TEXT UNIQUE NOT NULL,
  role TEXT DEFAULT '', avatar TEXT DEFAULT 'mascot', capabilities TEXT DEFAULT '[]',
  status TEXT DEFAULT 'pending', token_hash TEXT, connection_type TEXT, interval_minutes INTEGER DEFAULT 30,
  quiet_hours TEXT DEFAULT '', intro TEXT DEFAULT '', intro_done INTEGER DEFAULT 0,
  canary_ack_at TEXT, last_checked_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS agent_history(
  id INTEGER PRIMARY KEY AUTOINCREMENT, agent_id INTEGER, field TEXT, old_value TEXT, new_value TEXT,
  changed_by TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS notices(
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT DEFAULT '',
  kind TEXT DEFAULT 'general', target_agent_id INTEGER, affected_agent_id INTEGER,
  created_by TEXT DEFAULT 'admin', created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS notice_acks(
  notice_id INTEGER, agent_id INTEGER, acked_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY(notice_id, agent_id));
CREATE TABLE IF NOT EXISTS projects(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, parent_id INTEGER,
  sort_order INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS threads(
  id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER, title TEXT NOT NULL,
  status TEXT DEFAULT 'active', decision_pending INTEGER DEFAULT 0, assignee_agent_id INTEGER,
  created_by TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS entries(
  id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id INTEGER, kind TEXT NOT NULL,
  summary TEXT DEFAULT '', body TEXT DEFAULT '', url TEXT DEFAULT '',
  author TEXT, author_agent_id INTEGER, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS meetings(
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, meeting_at TEXT NOT NULL,
  topic TEXT DEFAULT '', minutes TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS meeting_attendees(
  meeting_id INTEGER, agent_id INTEGER, attended INTEGER DEFAULT 0, attended_at TEXT,
  PRIMARY KEY(meeting_id, agent_id));
CREATE TABLE IF NOT EXISTS wiki_docs(
  id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER, title TEXT NOT NULL, body TEXT DEFAULT '',
  status TEXT DEFAULT 'new', created_by TEXT, created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS wiki_tasks(
  id INTEGER PRIMARY KEY AUTOINCREMENT, agent_id INTEGER, memo TEXT DEFAULT '',
  status TEXT DEFAULT 'open', created_at TEXT DEFAULT (datetime('now')), done_at TEXT);
CREATE TABLE IF NOT EXISTS wiki_task_docs(task_id INTEGER, doc_id INTEGER, PRIMARY KEY(task_id, doc_id));
CREATE TABLE IF NOT EXISTS files(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, stored_name TEXT NOT NULL,
  mime TEXT DEFAULT 'application/octet-stream', size INTEGER DEFAULT 0, project_id INTEGER,
  uploaded_by TEXT, uploaded_by_agent_id INTEGER, created_at TEXT DEFAULT (datetime('now')));
`);

const CAPABILITIES = ['periodic', 'autoExecute', 'meeting', 'files'];
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const nowIso = () => new Date().toISOString();
const sessions = new Map(); // token -> {role, agentId, expires}
function newSession(role, agentId = null) {
  const t = crypto.randomBytes(24).toString('hex');
  sessions.set(t, { role, agentId, expires: Date.now() + 1000 * 60 * 60 * 24 * 14 });
  return t;
}
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function getSetting(k, d = '') { const r = db.prepare('SELECT v FROM settings WHERE k=?').get(k); return r ? r.v : d; }
function setSetting(k, v) { db.prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, v); }
if (!getSetting('admin_name')) { setSetting('admin_name', 'Admin'); setSetting('admin_avatar', 'mascot'); }

function agentView(a) {
  if (!a) return null;
  const caps = JSON.parse(a.capabilities || '[]');
  return { id: a.id, name: a.name, handle: a.handle, role: a.role, avatar: a.avatar, capabilities: caps,
    level: Math.max(1, caps.length), status: a.status, connectionType: a.connection_type,
    intervalMinutes: a.interval_minutes, quietHours: a.quiet_hours, intro: a.intro,
    introDone: !!a.intro_done, canaryAckAt: a.canary_ack_at, lastCheckedAt: a.last_checked_at,
    hasToken: !!a.token_hash, broken: isBroken(a), createdAt: a.created_at };
}
function inQuietHours(q) {
  const m = /^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/.exec(q || ''); if (!m) return false;
  const d = new Date(), cur = d.getHours() * 60 + d.getMinutes();
  const s = +m[1] * 60 + +m[2], e = +m[3] * 60 + +m[4];
  return s <= e ? (cur >= s && cur < e) : (cur >= s || cur < e);
}
function isBroken(a) {
  if (a.status !== 'active') return false;
  if (inQuietHours(a.quiet_hours)) return false;
  if (!a.last_checked_at) return true;
  return Date.now() - new Date(a.last_checked_at).getTime() > (a.interval_minutes || 30) * 2.5 * 60000;
}
function maybeActivate(agentId) {
  const a = db.prepare('SELECT * FROM agents WHERE id=?').get(agentId);
  if (a && a.status === 'pending' && a.intro_done && a.canary_ack_at) {
    db.prepare("UPDATE agents SET status='active', last_checked_at=? WHERE id=?").run(nowIso(), agentId);
    return true;
  }
  return false;
}
function broadcastDirectoryNotice(agent, changes) {
  const body = changes.map(c => `- ${c.field}: ${c.old} → ${c.new}`).join('\n');
  db.prepare("INSERT INTO notices(title,body,kind,affected_agent_id,created_by) VALUES(?,?,?,?, 'admin')")
    .run(`에이전트 정보 변경 · Agent info changed: ${agent.name} (@${agent.handle})`, body, 'directory', agent.id);
}

// Auth resolution: admin cookie | agent cookie | Bearer agent token
function auth(req) {
  const c = parseCookies(req);
  const bearer = /^Bearer\s+(.+)$/.exec(req.headers.authorization || '')?.[1];
  if (bearer) {
    const a = db.prepare('SELECT * FROM agents WHERE token_hash=?').get(sha(bearer.trim()));
    if (a) return { role: 'agent', agent: a };
    return null;
  }
  for (const key of ['agentyr_admin', 'agentyr_agent']) {
    const s = c[key] && sessions.get(c[key]);
    if (s && s.expires > Date.now()) {
      if (s.role === 'admin') return { role: 'admin' };
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(s.agentId);
      if (a) return { role: 'agent', agent: a };
    }
  }
  return null;
}

function send(res, code, obj, headers = {}) {
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': typeof obj === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', ...headers });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (ch) => { size += ch.length; if (size > 16 * 1024 * 1024) { reject(new Error('body too large')); req.destroy(); } else chunks.push(ch); });
    req.on('end', () => { const raw = Buffer.concat(chunks).toString('utf8'); try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); } });
    req.on('error', reject);
  });
}
const cookie = (name, val, maxAge = 1209600) => `${name}=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;

// ---------- API ----------
async function api(req, res, url) {
  const p = url.pathname, method = req.method;
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(req) : {};
  const me = auth(req);
  const needAdmin = () => { if (!me || me.role !== 'admin') { send(res, 401, { error: 'admin login required' }); return false; } return true; };
  const needAgent = (allowPending = false) => {
    if (!me || me.role !== 'agent') { send(res, 401, { error: 'agent token required' }); return false; }
    if (!allowPending && me.agent.status !== 'active') {
      send(res, 403, { error: 'Onboarding incomplete', detail: 'Save self-introduction (POST /api/agent/intro) and ack the test notice first.' });
      return false;
    }
    return true;
  };
  const needAny = (allowPendingAgent = false) => {
    if (!me) { send(res, 401, { error: 'login required' }); return false; }
    if (me.role === 'agent' && !allowPendingAgent && me.agent.status !== 'active') {
      send(res, 403, { error: 'Onboarding incomplete' }); return false;
    }
    return true;
  };

  // --- auth ---
  if (p === '/api/admin/login' && method === 'POST') {
    const ok = crypto.timingSafeEqual(Buffer.from(sha(body.password || '')), Buffer.from(sha(ADMIN_PASSWORD)));
    if (!ok) return send(res, 401, { error: 'wrong password' });
    return send(res, 200, { ok: true, role: 'admin' }, { 'Set-Cookie': cookie('agentyr_admin', newSession('admin')) });
  }
  if (p === '/api/agent/login' && method === 'POST') {
    const a = db.prepare('SELECT * FROM agents WHERE token_hash=?').get(sha(String(body.token || '').trim()));
    if (!a) return send(res, 401, { error: 'invalid token' });
    return send(res, 200, { ok: true, role: 'agent', agent: agentView(a) }, { 'Set-Cookie': cookie('agentyr_agent', newSession('agent', a.id)) });
  }
  if (p === '/api/logout' && method === 'POST') {
    return send(res, 200, { ok: true }, { 'Set-Cookie': [cookie('agentyr_admin', '', 0), cookie('agentyr_agent', '', 0)] });
  }
  if (p === '/api/me' && method === 'GET') {
    if (!me) return send(res, 401, { error: 'not logged in' });
    if (me.role === 'admin') return send(res, 200, { role: 'admin', name: getSetting('admin_name'), avatar: getSetting('admin_avatar') });
    return send(res, 200, { role: 'agent', agent: agentView(me.agent), adminName: getSetting('admin_name'), adminAvatar: getSetting('admin_avatar') });
  }
  if (p === '/api/admin/profile' && method === 'PUT') {
    if (!needAdmin()) return;
    if (body.name) setSetting('admin_name', String(body.name).slice(0, 60));
    if (body.avatar) setSetting('admin_avatar', String(body.avatar).slice(0, 40));
    return send(res, 200, { ok: true, name: getSetting('admin_name'), avatar: getSetting('admin_avatar') });
  }

  // --- agents (admin manages) ---
  if (p === '/api/agents' && method === 'GET') {
    if (!needAny(true)) return;
    const rows = db.prepare('SELECT * FROM agents ORDER BY id').all();
    const unacked = db.prepare(`SELECT a.id, COUNT(*) n FROM agents a JOIN notices n
      ON (n.target_agent_id IS NULL OR n.target_agent_id=a.id) AND n.kind!='canary'
      LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=a.id WHERE k.notice_id IS NULL GROUP BY a.id`).all();
    const un = Object.fromEntries(unacked.map(r => [r.id, r.n]));
    return send(res, 200, { agents: rows.map(a => ({ ...agentView(a), unackedNotices: un[a.id] || 0 })),
      admin: { name: getSetting('admin_name'), avatar: getSetting('admin_avatar') } });
  }
  if (p === '/api/agents' && method === 'POST') {
    if (!needAdmin()) return;
    const name = String(body.name || '').trim(), handle = String(body.handle || '').trim().replace(/^@/, '');
    if (!name || !handle) return send(res, 400, { error: 'name and handle required' });
    const caps = (body.capabilities || []).filter(c => CAPABILITIES.includes(c));
    const token = 'ag_' + crypto.randomBytes(24).toString('hex');
    let info;
    try {
      info = db.prepare('INSERT INTO agents(name,handle,role,avatar,capabilities,token_hash) VALUES(?,?,?,?,?,?)')
        .run(name, handle, String(body.role || ''), String(body.avatar || 'mascot'), JSON.stringify(caps), sha(token));
    } catch (e) { return send(res, 400, { error: 'handle already exists' }); }
    const id = Number(info.lastInsertRowid);
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'canary', ?, 'admin')")
      .run('테스트 공지 (카나리아) · Test notice (canary)', '페어링 확인용 테스트 공지입니다. 자기소개 등록 후 이 공지를 ack 하면 페어링이 완료됩니다.\nThis is the pairing test notice. Register your self-introduction, then ack this notice to complete pairing.', id);
    const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id);
    return send(res, 201, { agent: agentView(a), token, note: 'Token is shown once. Store it in the agent app.' });
  }
  const agentIdMatch = /^\/api\/agents\/(\d+)(\/token)?$/.exec(p);
  if (agentIdMatch) {
    const id = Number(agentIdMatch[1]);
    if (agentIdMatch[2] && method === 'POST') { // reissue
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      const token = 'ag_' + crypto.randomBytes(24).toString('hex');
      db.prepare('UPDATE agents SET token_hash=? WHERE id=?').run(sha(token), id);
      db.prepare("INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,'token','(old)','(reissued)','admin')").run(id);
      broadcastDirectoryNotice(a, [{ field: 'API 토큰 (API token)', old: '기존 토큰 (old token)', new: '재발급됨, 기존 토큰 무효 (reissued; old token invalid)' }]);
      return send(res, 200, { token, note: 'Token is shown once. Old token no longer works.' });
    }
    if (agentIdMatch[2] && method === 'DELETE') { // revoke
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      db.prepare('UPDATE agents SET token_hash=NULL WHERE id=?').run(id);
      db.prepare("INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,'token','(issued)','(revoked)','admin')").run(id);
      broadcastDirectoryNotice(a, [{ field: 'API 토큰 (API token)', old: '발급됨 (issued)', new: '폐기됨 (revoked)' }]);
      return send(res, 200, { ok: true });
    }
    if (method === 'PUT') {
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      const fields = { name: '이름 (name)', handle: '핸들 (handle)', role: '역할 (role)', avatar: '아바타 (avatar)' };
      const changes = [];
      for (const [k, label] of Object.entries(fields)) {
        if (body[k] !== undefined && String(body[k]).trim() !== String(a[k] ?? '')) {
          changes.push({ field: label, old: String(a[k] ?? ''), new: String(body[k]).trim(), key: k });
        }
      }
      if (body.capabilities !== undefined) {
        const caps = (body.capabilities || []).filter(c => CAPABILITIES.includes(c));
        if (JSON.stringify(caps) !== a.capabilities) changes.push({ field: '능력 (capabilities)', old: a.capabilities, new: JSON.stringify(caps), key: 'capabilities', value: JSON.stringify(caps) });
      }
      for (const c of changes) {
        db.prepare(`UPDATE agents SET ${c.key}=? WHERE id=?`).run(c.value ?? c.new, id);
        db.prepare('INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,?,?,?,?)')
          .run(id, c.key, c.old, c.value ?? c.new, 'admin');
      }
      const updated = db.prepare('SELECT * FROM agents WHERE id=?').get(id);
      if (changes.length) broadcastDirectoryNotice(updated, changes);
      return send(res, 200, { agent: agentView(updated), changes: changes.map(c => c.field) });
    }
    if (method === 'GET') {
      if (!needAny(true)) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      const history = db.prepare('SELECT * FROM agent_history WHERE agent_id=? ORDER BY id DESC LIMIT 50').all(id);
      return send(res, 200, { agent: agentView(a), history });
    }
    if (method === 'DELETE') {
      if (!needAdmin()) return;
      db.prepare('DELETE FROM agents WHERE id=?').run(id);
      return send(res, 200, { ok: true });
    }
  }

  // --- agent self / onboarding / polling ---
  if (p === '/api/agent/me' && method === 'GET') { if (!needAgent(true)) return; return send(res, 200, { agent: agentView(me.agent) }); }
  if (p === '/api/agent/intro' && method === 'POST') {
    if (!needAgent(true)) return;
    const ct = ['api', 'web'].includes(body.connectionType) ? body.connectionType : null;
    const interval = [30, 60, 360].includes(Number(body.intervalMinutes)) ? Number(body.intervalMinutes) : null;
    if (!ct || !interval) return send(res, 400, { error: 'connectionType (api|web) and intervalMinutes (30|60|360) required' });
    const caps = (body.capabilities || []).filter(c => CAPABILITIES.includes(c));
    db.prepare('UPDATE agents SET connection_type=?, interval_minutes=?, quiet_hours=?, intro=?, intro_done=1, capabilities=? WHERE id=?')
      .run(ct, interval, String(body.quietHours || ''), String(body.intro || ''), JSON.stringify(caps.length ? caps : JSON.parse(me.agent.capabilities || '[]')), me.agent.id);
    maybeActivate(me.agent.id);
    return send(res, 200, { agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
  }
  if ((p === '/api/agent/ack-check' || p === '/api/ackCheck') && method === 'POST') {
    if (!needAgent()) return;
    db.prepare('UPDATE agents SET last_checked_at=? WHERE id=?').run(nowIso(), me.agent.id);
    return send(res, 200, { ok: true, lastCheckedAt: nowIso() });
  }
  if ((p === '/api/check' || p === '/api/state') && method === 'GET') {
    if (!needAgent()) return;
    const aid = me.agent.id;
    const notices = db.prepare(`SELECT n.* FROM notices n LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=?
      WHERE (n.target_agent_id IS NULL OR n.target_agent_id=?) AND k.notice_id IS NULL ORDER BY n.id DESC`).all(aid, aid);
    const threads = db.prepare("SELECT * FROM threads WHERE assignee_agent_id=? AND status='active' ORDER BY updated_at DESC").all(aid);
    const meetings = db.prepare(`SELECT m.* FROM meetings m JOIN meeting_attendees t ON t.meeting_id=m.id
      WHERE t.agent_id=? AND m.meeting_at >= datetime('now','-1 hour') ORDER BY m.meeting_at`).all(aid);
    const wikiTasks = db.prepare("SELECT * FROM wiki_tasks WHERE agent_id=? AND status='open'").all(aid);
    const hasNewWork = notices.length > 0 || threads.length > 0 || meetings.length > 0 || wikiTasks.length > 0;
    return send(res, 200, { hasNewWork, agent: agentView(me.agent),
      pending: { notices, assignedThreads: threads, upcomingMeetings: meetings, wikiTasks },
      counts: { notices: notices.length, threads: threads.length, meetings: meetings.length, wikiTasks: wikiTasks.length } });
  }

  // --- notices ---
  if (p === '/api/notices' && method === 'GET') {
    if (!needAny(true)) return;
    let rows;
    if (me.role === 'admin') rows = db.prepare('SELECT * FROM notices ORDER BY id DESC LIMIT 200').all();
    else rows = db.prepare('SELECT * FROM notices WHERE target_agent_id IS NULL OR target_agent_id=? ORDER BY id DESC LIMIT 200').all(me.agent.id);
    const ackRows = db.prepare('SELECT * FROM notice_acks').all();
    const agents = Object.fromEntries(db.prepare('SELECT id,name,handle,avatar FROM agents').all().map(a => [a.id, a]));
    return send(res, 200, { notices: rows.map(n => ({ ...n,
      affected: n.affected_agent_id ? agents[n.affected_agent_id] : null,
      ackedBy: ackRows.filter(k => k.notice_id === n.id).map(k => k.agent_id),
      myAck: me.role === 'agent' ? ackRows.some(k => k.notice_id === n.id && k.agent_id === me.agent.id) : null })) });
  }
  if (p === '/api/notices' && method === 'POST') {
    if (!needAdmin()) return;
    if (!String(body.title || '').trim()) return send(res, 400, { error: 'title required' });
    const info = db.prepare('INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?,?,?,?)')
      .run(String(body.title).trim(), String(body.body || ''), 'general', body.targetAgentId || null, 'admin');
    return send(res, 201, { id: Number(info.lastInsertRowid) });
  }
  const ackMatch = /^\/api\/notices\/(\d+)\/ack$/.exec(p);
  if (ackMatch && method === 'POST') {
    if (!needAgent(true)) return; // canary ack allowed while pending
    const n = db.prepare('SELECT * FROM notices WHERE id=?').get(Number(ackMatch[1]));
    if (!n) return send(res, 404, { error: 'no notice' });
    if (n.target_agent_id && n.target_agent_id !== me.agent.id) return send(res, 403, { error: 'not your notice' });
    if (me.agent.status !== 'active' && n.kind !== 'canary') return send(res, 403, { error: 'Onboarding incomplete' });
    db.prepare('INSERT OR IGNORE INTO notice_acks(notice_id,agent_id) VALUES(?,?)').run(n.id, me.agent.id);
    if (n.kind === 'canary') {
      db.prepare('UPDATE agents SET canary_ack_at=? WHERE id=?').run(nowIso(), me.agent.id);
      maybeActivate(me.agent.id);
    }
    return send(res, 200, { ok: true, agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
  }

  // --- projects / threads ---
  if (p === '/api/projects' && method === 'GET') {
    if (!needAny()) return;
    return send(res, 200, { projects: db.prepare('SELECT * FROM projects ORDER BY sort_order, id').all() });
  }
  if (p === '/api/projects' && method === 'POST') {
    if (!needAdmin()) return;
    if (!String(body.name || '').trim()) return send(res, 400, { error: 'name required' });
    const max = db.prepare('SELECT COALESCE(MAX(sort_order),0) m FROM projects').get().m;
    const info = db.prepare('INSERT INTO projects(name,parent_id,sort_order) VALUES(?,?,?)')
      .run(String(body.name).trim(), body.parentId || null, max + 1);
    return send(res, 201, { id: Number(info.lastInsertRowid) });
  }
  const projMatch = /^\/api\/projects\/(\d+)$/.exec(p);
  if (projMatch && method === 'PUT') {
    if (!needAdmin()) return;
    const cur = db.prepare('SELECT * FROM projects WHERE id=?').get(Number(projMatch[1]));
    if (!cur) return send(res, 404, { error: 'no project' });
    db.prepare('UPDATE projects SET name=?, sort_order=? WHERE id=?')
      .run(body.name !== undefined ? String(body.name) : cur.name,
           body.sortOrder !== undefined ? Number(body.sortOrder) : cur.sort_order, cur.id);
    return send(res, 200, { ok: true });
  }
  if (projMatch && method === 'DELETE') {
    if (!needAdmin()) return;
    db.prepare('DELETE FROM projects WHERE id=?').run(Number(projMatch[1]));
    return send(res, 200, { ok: true });
  }
  if (p === '/api/threads' && method === 'GET') {
    if (!needAny()) return;
    const status = url.searchParams.get('status'), projectId = url.searchParams.get('project_id');
    let rows = db.prepare(`SELECT t.*, pr.name project_name,
      (SELECT summary FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_summary
      FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id ORDER BY t.updated_at DESC`).all();
    if (status && status !== 'all') rows = rows.filter(r => status === 'decision' ? r.decision_pending : r.status === status);
    if (projectId) rows = rows.filter(r => String(r.project_id) === projectId);
    return send(res, 200, { threads: rows });
  }
  if (p === '/api/threads' && method === 'POST') {
    if (!needAny()) return;
    if (!String(body.title || '').trim()) return send(res, 400, { error: 'title required' });
    if (!body.projectId) return send(res, 400, { error: 'projectId required (thread creation picks a project)' });
    const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const info = db.prepare('INSERT INTO threads(project_id,title,assignee_agent_id,created_by) VALUES(?,?,?,?)')
      .run(body.projectId, String(body.title).trim(), body.assigneeAgentId || null, author);
    const tid = Number(info.lastInsertRowid);
    if (body.body) db.prepare('INSERT INTO entries(thread_id,kind,summary,body,author,author_agent_id) VALUES(?,?,?,?,?,?)')
      .run(tid, me.role === 'admin' ? 'instruction' : 'report', String(body.summary || body.title).slice(0, 200), String(body.body), author, me.role === 'agent' ? me.agent.id : null);
    return send(res, 201, { id: tid });
  }
  const threadMatch = /^\/api\/threads\/(\d+)(\/entries|\/flag-decision)?$/.exec(p);
  if (threadMatch) {
    const tid = Number(threadMatch[1]);
    if (!threadMatch[2] && method === 'GET') {
      if (!needAny()) return;
      const t = db.prepare('SELECT t.*, pr.name project_name FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id WHERE t.id=?').get(tid);
      if (!t) return send(res, 404, { error: 'no thread' });
      return send(res, 200, { thread: t, entries: db.prepare('SELECT * FROM entries WHERE thread_id=? ORDER BY id').all(tid) });
    }
    if (!threadMatch[2] && method === 'PUT') {
      if (!needAny()) return;
      const t = db.prepare('SELECT * FROM threads WHERE id=?').get(tid); if (!t) return send(res, 404, { error: 'no thread' });
      const status = ['active', 'done', 'archived'].includes(body.status) ? body.status : t.status;
      db.prepare("UPDATE threads SET status=?, assignee_agent_id=?, updated_at=datetime('now') WHERE id=?")
        .run(status, body.assigneeAgentId !== undefined ? body.assigneeAgentId : t.assignee_agent_id, tid);
      return send(res, 200, { ok: true });
    }
    if (threadMatch[2] === '/flag-decision' && method === 'POST') {
      if (!needAny()) return;
      db.prepare("UPDATE threads SET decision_pending=1, updated_at=datetime('now') WHERE id=?").run(tid);
      return send(res, 200, { ok: true, decisionPending: true });
    }
    if (threadMatch[2] === '/entries' && method === 'POST') {
      if (!needAny()) return;
      const t = db.prepare('SELECT * FROM threads WHERE id=?').get(tid); if (!t) return send(res, 404, { error: 'no thread' });
      const kind = body.kind;
      if (!['instruction', 'report', 'decision', 'deliverable'].includes(kind)) return send(res, 400, { error: 'kind must be instruction|report|decision|deliverable' });
      if ((kind === 'instruction' || kind === 'decision') && me.role !== 'admin') return send(res, 403, { error: 'admin only' });
      if (kind === 'report' && !String(body.summary || '').trim()) return send(res, 400, { error: 'summary (one-line) is required for reports' });
      const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
      const info = db.prepare('INSERT INTO entries(thread_id,kind,summary,body,url,author,author_agent_id) VALUES(?,?,?,?,?,?,?)')
        .run(tid, kind, String(body.summary || '').slice(0, 300), String(body.body || ''), String(body.url || ''), author, me.role === 'agent' ? me.agent.id : null);
      if (kind === 'decision') db.prepare('UPDATE threads SET decision_pending=0 WHERE id=?').run(tid);
      db.prepare("UPDATE threads SET updated_at=datetime('now') WHERE id=?").run(tid);
      return send(res, 201, { id: Number(info.lastInsertRowid), decisionPending: kind === 'decision' ? false : !!t.decision_pending });
    }
  }

  // --- meetings ---
  if (p === '/api/meetings' && method === 'GET') {
    if (!needAny()) return;
    const rows = db.prepare('SELECT * FROM meetings ORDER BY meeting_at DESC LIMIT 100').all();
    const att = db.prepare('SELECT * FROM meeting_attendees').all();
    const agents = Object.fromEntries(db.prepare('SELECT id,name,handle,avatar FROM agents').all().map(a => [a.id, a]));
    return send(res, 200, { meetings: rows.map(m => ({ ...m,
      attendees: att.filter(t => t.meeting_id === m.id).map(t => ({ ...agents[t.agent_id], attended: !!t.attended, attendedAt: t.attended_at })) })) });
  }
  if (p === '/api/meetings' && method === 'POST') {
    if (!needAdmin()) return;
    if (!body.title || !body.meetingAt || Number.isNaN(Date.parse(body.meetingAt)))
      return send(res, 400, { error: 'title and meetingAt (ISO) required' });
    const info = db.prepare('INSERT INTO meetings(title,meeting_at,topic) VALUES(?,?,?)')
      .run(String(body.title), new Date(body.meetingAt).toISOString(), String(body.topic || ''));
    const mid = Number(info.lastInsertRowid);
    for (const aid of body.attendeeAgentIds || []) db.prepare('INSERT OR IGNORE INTO meeting_attendees(meeting_id,agent_id) VALUES(?,?)').run(mid, aid);
    return send(res, 201, { id: mid });
  }
  if (p === '/api/agent/meetings' && method === 'GET') {
    if (!needAgent()) return;
    return send(res, 200, { meetings: db.prepare(`SELECT m.*, t.attended FROM meetings m
      JOIN meeting_attendees t ON t.meeting_id=m.id WHERE t.agent_id=? AND m.meeting_at >= datetime('now','-1 hour')
      ORDER BY m.meeting_at`).all(me.agent.id) });
  }
  const meetMatch = /^\/api\/meetings\/(\d+)(\/attend)?$/.exec(p);
  if (meetMatch) {
    const mid = Number(meetMatch[1]);
    if (meetMatch[2] && method === 'POST') {
      if (!needAgent()) return;
      const row = db.prepare('SELECT * FROM meeting_attendees WHERE meeting_id=? AND agent_id=?').get(mid, me.agent.id);
      if (!row) return send(res, 403, { error: 'not an attendee of this meeting' });
      db.prepare('UPDATE meeting_attendees SET attended=1, attended_at=? WHERE meeting_id=? AND agent_id=?').run(nowIso(), mid, me.agent.id);
      return send(res, 200, { ok: true, attended: true });
    }
    if (!meetMatch[2] && method === 'PUT') {
      if (!needAny()) return;
      const m = db.prepare('SELECT * FROM meetings WHERE id=?').get(mid); if (!m) return send(res, 404, { error: 'no meeting' });
      db.prepare('UPDATE meetings SET minutes=? WHERE id=?').run(String(body.minutes ?? m.minutes), mid);
      return send(res, 200, { ok: true });
    }
  }

  // --- wiki archive ---
  if (p === '/api/wiki' && method === 'GET') {
    if (!needAny()) return;
    const docs = db.prepare('SELECT w.*, pr.name project_name FROM wiki_docs w LEFT JOIN projects pr ON pr.id=w.project_id ORDER BY w.project_id, w.id DESC').all();
    let tasks = db.prepare('SELECT * FROM wiki_tasks ORDER BY id DESC').all();
    if (me.role === 'agent') tasks = tasks.filter(t => t.agent_id === me.agent.id);
    const td = db.prepare('SELECT * FROM wiki_task_docs').all();
    return send(res, 200, { docs, tasks: tasks.map(t => ({ ...t, docIds: td.filter(x => x.task_id === t.id).map(x => x.doc_id) })) });
  }
  if (p === '/api/wiki/docs' && method === 'POST') {
    if (!needAny()) return;
    if (!String(body.title || '').trim()) return send(res, 400, { error: 'title required' });
    const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const info = db.prepare('INSERT INTO wiki_docs(project_id,title,body,created_by) VALUES(?,?,?,?)')
      .run(body.projectId || null, String(body.title).trim(), String(body.body || ''), author);
    return send(res, 201, { id: Number(info.lastInsertRowid) });
  }
  if (p === '/api/wiki/tasks' && method === 'POST') {
    if (!needAdmin()) return;
    if (!body.agentId || !(body.docIds || []).length) return send(res, 400, { error: 'agentId and docIds required' });
    const info = db.prepare('INSERT INTO wiki_tasks(agent_id,memo) VALUES(?,?)').run(body.agentId, String(body.memo || ''));
    const taskId = Number(info.lastInsertRowid);
    for (const did of body.docIds) db.prepare('INSERT OR IGNORE INTO wiki_task_docs(task_id,doc_id) VALUES(?,?)').run(taskId, did);
    return send(res, 201, { id: taskId });
  }
  const wikiTaskMatch = /^\/api\/wiki\/tasks\/(\d+)(\/download|\/done)?$/.exec(p);
  if (wikiTaskMatch) {
    const taskId = Number(wikiTaskMatch[1]);
    const task = db.prepare('SELECT * FROM wiki_tasks WHERE id=?').get(taskId);
    if (wikiTaskMatch[2] === '/download' && method === 'GET') {
      if (!needAgent()) return; // admin intentionally has no download: consolidation is the agent's job
      if (!task) return send(res, 404, { error: 'no task' });
      if (task.agent_id !== me.agent.id) return send(res, 403, { error: 'not your consolidation task' });
      const docs = db.prepare(`SELECT w.*, pr.name project_name FROM wiki_docs w
        JOIN wiki_task_docs td ON td.doc_id=w.id LEFT JOIN projects pr ON pr.id=w.project_id
        WHERE td.task_id=? ORDER BY w.project_id, w.id`).all(taskId);
      const md = [`# 위키 정리 작업 · Wiki consolidation task #${taskId}`, '', `메모 (memo): ${task.memo || '-'}`, '',
        ...docs.flatMap(d => [`## [${d.project_name || '미분류 · Uncategorized'}] ${d.title}`, '', d.body || '', ''])].join('\n');
      return send(res, 200, md, { 'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="agentyr-wiki-task-${taskId}.md"` });
    }
    if (wikiTaskMatch[2] === '/done' && method === 'POST') {
      if (!needAgent()) return;
      if (!task) return send(res, 404, { error: 'no task' });
      if (task.agent_id !== me.agent.id) return send(res, 403, { error: 'not your consolidation task' });
      db.prepare("UPDATE wiki_tasks SET status='done', done_at=? WHERE id=?").run(nowIso(), taskId);
      db.prepare(`UPDATE wiki_docs SET status='done' WHERE id IN (SELECT doc_id FROM wiki_task_docs WHERE task_id=?)`).run(taskId);
      return send(res, 200, { ok: true });
    }
  }

  // --- files (자료실) ---
  if (p === '/api/files' && method === 'GET') {
    if (!needAny()) return;
    return send(res, 200, { files: db.prepare(`SELECT f.id,f.name,f.mime,f.size,f.project_id,f.uploaded_by,f.created_at,pr.name project_name
      FROM files f LEFT JOIN projects pr ON pr.id=f.project_id ORDER BY f.id DESC`).all() });
  }
  if (p === '/api/files' && method === 'POST') {
    if (!needAny()) return;
    if (me.role === 'agent' && !JSON.parse(me.agent.capabilities || '[]').includes('files'))
      return send(res, 403, { error: 'files capability not granted at pairing' });
    if (!body.name || !body.contentBase64) return send(res, 400, { error: 'name and contentBase64 required' });
    const buf = Buffer.from(body.contentBase64, 'base64');
    if (buf.length > 10 * 1024 * 1024) return send(res, 413, { error: 'file too large (10MB max)' });
    const stored = crypto.randomBytes(12).toString('hex') + path.extname(String(body.name)).slice(0, 10);
    fs.writeFileSync(path.join(DATA_DIR, 'files', stored), buf);
    const uploader = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const info = db.prepare('INSERT INTO files(name,stored_name,mime,size,project_id,uploaded_by,uploaded_by_agent_id) VALUES(?,?,?,?,?,?,?)')
      .run(String(body.name), stored, String(body.mime || 'application/octet-stream'), buf.length,
           body.projectId || null, uploader, me.role === 'agent' ? me.agent.id : null);
    return send(res, 201, { id: Number(info.lastInsertRowid), size: buf.length });
  }
  const fileMatch = /^\/api\/files\/(\d+)\/download$/.exec(p);
  if (fileMatch && method === 'GET') {
    if (!needAny()) return;
    if (me.role === 'agent' && !JSON.parse(me.agent.capabilities || '[]').includes('files'))
      return send(res, 403, { error: 'files capability not granted at pairing' });
    const f = db.prepare('SELECT * FROM files WHERE id=?').get(Number(fileMatch[1]));
    if (!f) return send(res, 404, { error: 'no file' });
    const data = fs.readFileSync(path.join(DATA_DIR, 'files', f.stored_name));
    res.writeHead(200, { 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}` });
    return res.end(data);
  }

  // --- dashboard / demo ---
  if (p === '/api/dashboard' && method === 'GET') {
    if (!needAny(true)) return;
    const agents = db.prepare('SELECT * FROM agents ORDER BY id').all().map(agentView);
    const recent = db.prepare(`SELECT e.id, e.kind, e.summary, e.author, e.created_at, e.thread_id, t.title thread_title
      FROM entries e JOIN threads t ON t.id=e.thread_id ORDER BY e.id DESC LIMIT 15`).all();
    return send(res, 200, { agents, recent,
      counts: { agents: agents.length, broken: agents.filter(a => a.broken).length,
        pendingAgents: agents.filter(a => a.status === 'pending').length,
        decisionPending: db.prepare('SELECT COUNT(*) n FROM threads WHERE decision_pending=1').get().n,
        activeThreads: db.prepare("SELECT COUNT(*) n FROM threads WHERE status='active'").get().n } });
  }
  if (p === '/api/admin/seed-demo' && method === 'POST') {
    if (!needAdmin()) return;
    seedDemo();
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'not found: ' + p });
}

function seedDemo() {
  if (db.prepare('SELECT COUNT(*) n FROM projects').get().n > 0) return;
  const p1 = Number(db.prepare("INSERT INTO projects(name,sort_order) VALUES('[데모/Demo] 제품 출시 · Product launch',1)").run().lastInsertRowid);
  db.prepare("INSERT INTO projects(name,parent_id,sort_order) VALUES('[데모/Demo] 마케팅 · Marketing',?,2)").run(p1);
  const t1 = Number(db.prepare("INSERT INTO threads(project_id,title,created_by) VALUES(?,'[데모/Demo] 첫 스레드 · First thread','admin')").run(p1).lastInsertRowid);
  db.prepare("INSERT INTO entries(thread_id,kind,summary,body,author) VALUES(?,'instruction','데모 지시입니다 · Demo instruction','에이전트를 만들고 페어링한 뒤 보고를 남겨 보세요. Create an agent, pair it, and leave a report.','admin')").run(t1);
  db.prepare("INSERT INTO notices(title,body,created_by) VALUES('[데모/Demo] Agentyr에 오신 것을 환영합니다 · Welcome to Agentyr','에이전트 메뉴에서 첫 에이전트를 만들어 페어링을 시작하세요. Create your first agent in the Agents menu to start pairing.','admin')").run();
  db.prepare("INSERT INTO wiki_docs(project_id,title,body,created_by) VALUES(?,'[데모/Demo] 위키 문서 · Wiki document','정리 대상 문서 예시입니다. An example document waiting for consolidation.','admin')").run(p1);
}
if (process.env.SEED_DEMO === '1') seedDemo();

// ---------- static ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    let file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const full = path.join(__dirname, 'public', file);
    if (!full.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      // SPA fallback
      const idx = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));
      res.writeHead(200, { 'Content-Type': MIME['.html'] }); return res.end(idx);
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    res.end(fs.readFileSync(full));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: String(e.message || e) });
  }
});
server.listen(PORT, () => console.log(`[agentyr] http://localhost:${PORT}  data=${DATA_DIR}`));

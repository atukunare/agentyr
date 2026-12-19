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
CREATE TABLE IF NOT EXISTS deliverables(
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL,
  kind TEXT DEFAULT 'other', body TEXT DEFAULT '', status TEXT DEFAULT 'unused',
  project_id INTEGER, file_id INTEGER, source_ref TEXT DEFAULT '',
  created_by TEXT, created_by_agent_id INTEGER,
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')), used_at TEXT);
CREATE TABLE IF NOT EXISTS files(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, stored_name TEXT NOT NULL,
  mime TEXT DEFAULT 'application/octet-stream', size INTEGER DEFAULT 0, project_id INTEGER,
  uploaded_by TEXT, uploaded_by_agent_id INTEGER, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS features(
  id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  version TEXT DEFAULT '1.0', description TEXT DEFAULT '', usage TEXT DEFAULT '',
  example TEXT DEFAULT '', api_changes TEXT DEFAULT '', breaking INTEGER DEFAULT 0,
  test_kind TEXT DEFAULT 'none', test_prompt TEXT DEFAULT '', test_expect TEXT DEFAULT '',
  created_by TEXT DEFAULT 'admin', created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS feature_versions(
  id INTEGER PRIMARY KEY AUTOINCREMENT, feature_id INTEGER, version TEXT, changelog TEXT DEFAULT '',
  breaking INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS web_sessions(
  token_hash TEXT PRIMARY KEY, role TEXT NOT NULL, agent_id INTEGER,
  expires_at INTEGER NOT NULL, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS feature_acks(
  feature_id INTEGER, agent_id INTEGER, acked_at TEXT, acked_version TEXT,
  test_passed_at TEXT, test_passed_version TEXT,
  PRIMARY KEY(feature_id, agent_id));
`);
// Migrations for DBs created before a column existed (old DBs keep working;
// existing agents default skills_required=0 so nothing retroactively blocks).
function addColumn(table, col, decl) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(r => r.name);
  if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${decl}`);
}
addColumn('agents', 'skills_required', 'INTEGER DEFAULT 0');
addColumn('agents', 'archive_test_at', 'TEXT');
addColumn('agents', 'magic_test_at', 'TEXT');
addColumn('deliverables', 'is_test', 'INTEGER DEFAULT 0');
addColumn('notices', 'feature_id', 'INTEGER');
addColumn('features', 'is_builtin', 'INTEGER DEFAULT 0');
for (const table of ['projects', 'threads', 'entries', 'notices', 'meetings', 'wiki_docs', 'deliverables', 'files'])
  addColumn(table, 'demo_key', 'TEXT');

// Demo seed content is stored once in a bilingual canonical form and marked
// with demo_key. API responses localize only those marked records for the
// viewer's UI language; user-created data is never translated. If a demo
// record's text is edited, its demo_key is cleared and it becomes user data.
const DEMO_CONTENT = {
  'project-launch': { name: {
    canonical: '[데모/Demo] 제품 출시 · Product launch',
    ko: '[데모] 제품 출시', en: '[Demo] Product launch' } },
  'project-marketing': { name: {
    canonical: '[데모/Demo] 마케팅 · Marketing',
    ko: '[데모] 마케팅', en: '[Demo] Marketing' } },
  'thread-first': { title: {
    canonical: '[데모/Demo] 첫 스레드 · First thread',
    ko: '[데모] 첫 스레드', en: '[Demo] First thread' } },
  'archive-social': {
    title: { canonical: '[데모/Demo] 소셜 문구 · Social copy',
      ko: '[데모] 소셜 문구', en: '[Demo] Social copy' },
    body: {
      canonical: '나중에 복사해서 쓸 문구 전문 예시입니다. 요약이 아니라 전문을 보관함에 넣습니다.\n' +
        'Full copy-ready text goes in the archive, not just a summary.\n' +
        '출처 스레드 · Source thread: [[thread:{threadId}]]',
      ko: '나중에 복사해서 쓸 문구 전문 예시입니다. 요약이 아니라 전문을 보관함에 넣습니다.\n출처 스레드: [[thread:{threadId}]]',
      en: 'Full copy-ready text goes in the archive, not just a summary.\nSource thread: [[thread:{threadId}]]' } },
  'archive-article': {
    title: { canonical: '[데모/Demo] 아티클 전문 · Full article',
      ko: '[데모] 아티클 전문', en: '[Demo] Full article' },
    body: {
      canonical: '아티클 전문 예시입니다. 관련 문구: [[archive:{archiveSocialId}]]\n' +
        'Example full article. Related copy: [[archive:{archiveSocialId}]]',
      ko: '아티클 전문 예시입니다. 관련 문구: [[archive:{archiveSocialId}]]',
      en: 'Example full article. Related copy: [[archive:{archiveSocialId}]]' } },
  'wiki-document': {
    title: { canonical: '[데모/Demo] 위키 문서 · Wiki document',
      ko: '[데모] 위키 문서', en: '[Demo] Wiki document' },
    body: {
      canonical: '정리 대상 문서 예시입니다. 산출물은 [[archive:{archiveSocialId}]]와 [[archive:{archiveArticleId}]]에, 작업 흐름은 [[thread:{threadId}]]에 있습니다.\n' +
        'Example document. Deliverables: [[archive:{archiveSocialId}]], [[archive:{archiveArticleId}]]; thread: [[thread:{threadId}]].',
      ko: '정리 대상 문서 예시입니다. 산출물은 [[archive:{archiveSocialId}]]와 [[archive:{archiveArticleId}]]에, 작업 흐름은 [[thread:{threadId}]]에 있습니다.',
      en: 'Example document. Deliverables: [[archive:{archiveSocialId}]], [[archive:{archiveArticleId}]]; thread: [[thread:{threadId}]].' } },
  'entry-instruction': {
    summary: { canonical: '데모 지시입니다 · Demo instruction',
      ko: '[데모] 지시입니다', en: '[Demo] Instruction' },
    body: {
      canonical: '에이전트를 만들고 페어링한 뒤 보고를 남겨 보세요. 관리자가 나중에 쓸 문구·글·이미지는 스레드에 묻지 말고 보관함에 제출하고, 보고 본문에서 [[archive:ID]]로 참조하세요.\n' +
        'Create an agent, pair it, and leave a report. Deliverables go to the archive; reference them as [[archive:ID]].',
      ko: '에이전트를 만들고 페어링한 뒤 보고를 남겨 보세요. 관리자가 나중에 쓸 문구·글·이미지는 스레드에 묻지 말고 보관함에 제출하고, 보고 본문에서 [[archive:ID]]로 참조하세요.',
      en: 'Create an agent, pair it, and leave a report. Deliverables go to the archive; reference them as [[archive:ID]].' } },
  'entry-report': {
    summary: { canonical: '[데모/Demo] 문구 보관함 제출 예시 · Archive submission example',
      ko: '[데모] 문구 보관함 제출 예시', en: '[Demo] Archive submission example' },
    body: {
      canonical: '문구 전문은 [[archive:{archiveSocialId}]]에, 아티클 전문은 [[archive:{archiveArticleId}]]에 넣었습니다. 정리 문서는 [[wiki:{wikiId}]]입니다.\n' +
        'Copy: [[archive:{archiveSocialId}]] · Article: [[archive:{archiveArticleId}]] · Wiki: [[wiki:{wikiId}]].',
      ko: '문구 전문은 [[archive:{archiveSocialId}]]에, 아티클 전문은 [[archive:{archiveArticleId}]]에 넣었습니다. 정리 문서는 [[wiki:{wikiId}]]입니다.',
      en: 'Copy: [[archive:{archiveSocialId}]] · Article: [[archive:{archiveArticleId}]] · Wiki: [[wiki:{wikiId}]].' } },
  'notice-welcome': {
    title: { canonical: '[데모/Demo] Agentyr에 오신 것을 환영합니다 · Welcome to Agentyr',
      ko: '[데모] Agentyr에 오신 것을 환영합니다', en: '[Demo] Welcome to Agentyr' },
    body: {
      canonical: '에이전트 메뉴에서 첫 에이전트를 만들어 페어링을 시작하세요. 보관함 예시는 [[archive:{archiveSocialId}]]이고, 매직링크는 본문에 `[[종류:ID]]` 형식으로 씁니다.\n' +
        'Create your first agent in the Agents menu. Archive example: [[archive:{archiveSocialId}]]; write magic links as `[[type:ID]]` in any body.',
      ko: '에이전트 메뉴에서 첫 에이전트를 만들어 페어링을 시작하세요. 보관함 예시는 [[archive:{archiveSocialId}]]이고, 매직링크는 본문에 `[[종류:ID]]` 형식으로 씁니다.',
      en: 'Create your first agent in the Agents menu. Archive example: [[archive:{archiveSocialId}]]; write magic links as `[[type:ID]]` in any body.' } },
  'meeting-weekly': {
    title: { canonical: '[데모/Demo] 주간 회의 · Weekly meeting',
      ko: '[데모] 주간 회의', en: '[Demo] Weekly meeting' },
    topic: {
      canonical: '이번 주 진행 상황과 결정 대기 항목을 확인합니다.\nReview this week’s progress and decisions waiting.',
      ko: '이번 주 진행 상황과 결정 대기 항목을 확인합니다.',
      en: 'Review this week’s progress and decisions waiting.' },
    minutes: {
      canonical: '결정 사항과 담당자를 여기에 기록하세요.\nRecord decisions and owners here.',
      ko: '결정 사항과 담당자를 여기에 기록하세요.',
      en: 'Record decisions and owners here.' } },
};
function demoRefs(row = {}) {
  const byKey = (table, key) => db.prepare(`SELECT id FROM ${table} WHERE demo_key=? ORDER BY id LIMIT 1`).get(key)?.id;
  const sourceThread = /\[\[thread:(\d+)\]\]/.exec(row.source_ref || '')?.[1];
  return {
    threadId: row.thread_id || sourceThread || byKey('threads', 'thread-first') || '',
    archiveSocialId: byKey('deliverables', 'archive-social') || '',
    archiveArticleId: byKey('deliverables', 'archive-article') || '',
    wikiId: byKey('wiki_docs', 'wiki-document') || '',
  };
}
function demoFieldText(key, field, lang, row = {}, refs = demoRefs(row)) {
  const text = DEMO_CONTENT[key]?.[field]?.[lang];
  if (!text) return null;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(refs[name] ?? ''));
}
function localizeDemoValue(value, lang, refs = null) {
  if (!lang || value == null || typeof value !== 'object') return value;
  refs = refs || demoRefs();
  if (Array.isArray(value)) return value.map(v => localizeDemoValue(v, lang, refs));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (k === 'demo_key' || k.endsWith('_demo_key')) continue;
    out[k] = localizeDemoValue(v, lang, refs);
  }
  const key = value.demo_key;
  if (key && DEMO_CONTENT[key]) {
    for (const field of Object.keys(DEMO_CONTENT[key])) {
      if (field in out) out[field] = demoFieldText(key, field, lang, value, refs);
    }
    if ('title' in out && !DEMO_CONTENT[key].title && DEMO_CONTENT[key].summary)
      out.title = demoFieldText(key, 'summary', lang, value, refs);
    if ('title' in out && !DEMO_CONTENT[key].title && DEMO_CONTENT[key].name)
      out.title = demoFieldText(key, 'name', lang, value, refs);
  }
  if (value.project_demo_key && 'project_name' in out)
    out.project_name = demoFieldText(value.project_demo_key, 'name', lang, value, refs) ?? out.project_name;
  if (value.thread_demo_key && 'thread_title' in out)
    out.thread_title = demoFieldText(value.thread_demo_key, 'title', lang, value, refs) ?? out.thread_title;
  if (value.last_entry_demo_key) {
    if ('last_summary' in out)
      out.last_summary = demoFieldText(value.last_entry_demo_key, 'summary', lang, value, refs) ?? out.last_summary;
    if ('last_body' in out)
      out.last_body = demoFieldText(value.last_entry_demo_key, 'body', lang, value, refs) ?? out.last_body;
  }
  return out;
}
function requestLang(req, url) {
  const explicit = String(req.headers['x-agentyr-lang'] || url?.searchParams.get('lang') || '').toLowerCase();
  if (explicit === 'ko' || explicit === 'en') return explicit;
  const accepted = String(req.headers['accept-language'] || '').toLowerCase()
    .split(',').map(x => x.trim().split(';')[0]);
  for (const tag of accepted) {
    if (tag.startsWith('ko')) return 'ko';
    if (tag.startsWith('en')) return 'en';
  }
  return null;
}
function demoFieldUnchanged(key, field, value, row = {}) {
  return ['canonical', 'ko', 'en'].some(lang => value === demoFieldText(key, field, lang, row));
}
// Backfill demo_key for demo data seeded before localized display existed.
// Require several exact seed records so a single user-created record that
// happens to share a demo title is not treated as demo data.
{
  const candidates = [
    ['projects', 'name', 'project-launch', ''],
    ['projects', 'name', 'project-marketing', ''],
    ['threads', 'title', 'thread-first', "AND created_by='admin'"],
    ['deliverables', 'title', 'archive-social', "AND created_by='admin'"],
    ['deliverables', 'title', 'archive-article', "AND created_by='admin'"],
    ['wiki_docs', 'title', 'wiki-document', "AND created_by='admin'"],
    ['entries', 'summary', 'entry-instruction', "AND author='admin'"],
    ['entries', 'summary', 'entry-report', "AND author='admin'"],
    ['notices', 'title', 'notice-welcome', "AND created_by='admin'"],
    ['meetings', 'title', 'meeting-weekly', ''],
  ].map(([table, field, key, extra]) => {
    const titleField = Object.keys(DEMO_CONTENT[key])[0];
    const rows = db.prepare(`SELECT id FROM ${table} WHERE demo_key IS NULL AND ${field}=? ${extra}`)
      .all(DEMO_CONTENT[key][titleField].canonical);
    return { table, key, rows };
  });
  if (candidates.reduce((n, c) => n + c.rows.length, 0) >= 3) {
    for (const c of candidates)
      for (const r of c.rows)
        db.prepare(`UPDATE ${c.table} SET demo_key=? WHERE id=?`).run(c.key, r.id);
  }
}

// Lv.1-4 comes only from the original four capabilities. Archive/magic are
// skill badges (declared at pairing, verified by a practice test or real use),
// kept out of the level count so the Lv.1-4 meaning never changes.
const LEVEL_CAPABILITIES = ['periodic', 'autoExecute', 'meeting', 'files'];
const SKILL_CAPABILITIES = ['archive', 'magic'];
const CAPABILITIES = [...LEVEL_CAPABILITIES, ...SKILL_CAPABILITIES];
// Archive + magic links ship with Agentyr. Their internal feature rows exist
// only to drive first-pairing practice tests and skill badges; they are not
// user-registered feature updates and must not appear in feature lists,
// adoption/unacked counts, link search, or feature notices.
const BUILTIN_FEATURE_KEYS = ['archive', 'magic-links'];
const isBuiltinFeature = (f) => !!f && (!!f.is_builtin || BUILTIN_FEATURE_KEYS.includes(f.key));
const NOT_BUILTIN_FEATURE_NOTICE = `NOT (n.kind='feature' AND n.feature_id IN
  (SELECT id FROM features WHERE COALESCE(is_builtin,0)=1 OR key IN ('archive','magic-links')))`;
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const nowIso = () => new Date().toISOString();
// Web sessions live in the DB (hashed) so admin and agent logins survive
// refreshes and restarts independently; neither login clears the other.
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14;
function newSession(role, agentId = null) {
  const t = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO web_sessions(token_hash,role,agent_id,expires_at) VALUES(?,?,?,?)')
    .run(sha(t), role, agentId, Date.now() + SESSION_TTL_MS);
  return t;
}
function sessionFromToken(token, role) {
  if (!token) return null;
  const row = db.prepare('SELECT * FROM web_sessions WHERE token_hash=? AND role=?').get(sha(token), role);
  if (!row) return null;
  if (row.expires_at <= Date.now()) {
    db.prepare('DELETE FROM web_sessions WHERE token_hash=?').run(row.token_hash);
    return null;
  }
  return row;
}
function deleteSession(token) {
  if (token) db.prepare('DELETE FROM web_sessions WHERE token_hash=?').run(sha(token));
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
if (!getSetting('admin_name')) { setSetting('admin_name', 'Admin'); setSetting('admin_avatar', 'person'); }
// Preview-confirmed admin avatar is the person line character; installs
// created before it existed still carry the old forced 'mascot' default.
else if (getSetting('admin_avatar') === 'mascot' && getSetting('admin_profile_set') !== '1') setSetting('admin_avatar', 'person');
// Public base URL for pairing instructions: PUBLIC_URL env wins (set it on
// Render/Railway/Fly/Docker behind a domain), otherwise derive from the
// request Host so a real deployment never hands agents a localhost address.
function publicUrl(req) {
  const env = (process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (env) return env;
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}
// First-run onboarding is needed only on a fresh install (no agents yet and
// not completed/skipped). Existing installs with agents are never forced back.
function onboardingState() {
  const agentCount = db.prepare('SELECT COUNT(*) n FROM agents').get().n;
  const activeAgents = db.prepare("SELECT COUNT(*) n FROM agents WHERE status='active'").get().n;
  const profileSet = getSetting('admin_profile_set') === '1' || getSetting('admin_name') !== 'Admin';
  const done = getSetting('onboarding_done') === '1' || activeAgents > 0;
  return { needed: !done && agentCount === 0, done, profileSet, agentCount, activeAgents };
}

function agentView(a) {
  if (!a) return null;
  const caps = JSON.parse(a.capabilities || '[]');
  const featureRows = db.prepare('SELECT id, version FROM features WHERE COALESCE(is_builtin,0)=0').all();
  const ackRows = db.prepare('SELECT * FROM feature_acks WHERE agent_id=?').all(a.id);
  const ackBy = Object.fromEntries(ackRows.map(r => [r.feature_id, r]));
  const adoption = { total: featureRows.length, acked: 0, passed: 0, unacked: 0 };
  for (const f of featureRows) {
    const k = ackBy[f.id];
    if (k?.acked_at && k.acked_version === f.version) adoption.acked++; else adoption.unacked++;
    if (k?.test_passed_at) adoption.passed++;
  }
  return { id: a.id, name: a.name, handle: a.handle, role: a.role, avatar: a.avatar, capabilities: caps,
    level: Math.max(1, caps.filter(c => LEVEL_CAPABILITIES.includes(c)).length),
    status: a.status, connectionType: a.connection_type,
    intervalMinutes: a.interval_minutes, quietHours: a.quiet_hours, intro: a.intro,
    introDone: !!a.intro_done, canaryAckAt: a.canary_ack_at, lastCheckedAt: a.last_checked_at,
    hasToken: !!a.token_hash, broken: isBroken(a), createdAt: a.created_at,
    skillsRequired: !!a.skills_required,
    onboarding: { intro: !!a.intro_done, canary: !!a.canary_ack_at,
      archiveTest: !!a.archive_test_at, magicTest: !!a.magic_test_at,
      skillsRequired: !!a.skills_required },
    skills: {
      archive: { declared: caps.includes('archive'), verifiedAt: a.archive_test_at || null },
      magic: { declared: caps.includes('magic'), verifiedAt: a.magic_test_at || null },
    },
    featureAdoption: adoption };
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
function onboardingRemaining(a) {
  const left = [];
  if (!a.intro_done) left.push('self-introduction (POST /api/agent/intro)');
  if (!a.canary_ack_at) left.push('test-notice ack');
  if (a.skills_required && !a.archive_test_at)
    left.push('archive practice test (POST /api/features/archive/test with title + full body)');
  if (a.skills_required && !a.magic_test_at)
    left.push('magic-link practice test (POST /api/features/magic-links/test with a body containing a resolvable [[type:ID]] link)');
  return left;
}
function maybeActivate(agentId) {
  const a = db.prepare('SELECT * FROM agents WHERE id=?').get(agentId);
  if (a && a.status === 'pending' && onboardingRemaining(a).length === 0) {
    db.prepare("UPDATE agents SET status='active', last_checked_at=? WHERE id=?").run(nowIso(), agentId);
    setSetting('onboarding_done', '1');
    return true;
  }
  return false;
}
// ---- feature rollout: register -> broadcast notice -> ack -> practice test ----
// Existing agents are never blocked by an unmastered feature; their unacked /
// unpassed state is only made visible (dashboard + agent list + feature page).
function featureView(f, agentId = null) {
  if (!f) return null;
  const versions = db.prepare('SELECT version, changelog, breaking, created_at FROM feature_versions WHERE feature_id=? ORDER BY id DESC').all(f.id);
  const agents = db.prepare('SELECT id,name,handle,avatar,status FROM agents ORDER BY id').all();
  const acks = Object.fromEntries(db.prepare('SELECT * FROM feature_acks WHERE feature_id=?').all(f.id).map(r => [r.agent_id, r]));
  const adoption = agents.map(a => {
    const k = acks[a.id];
    return { agentId: a.id, name: a.name, handle: a.handle, avatar: a.avatar, status: a.status,
      acked: !!(k?.acked_at && k.acked_version === f.version), ackedAt: k?.acked_at || null,
      testPassed: !!k?.test_passed_at, testPassedAt: k?.test_passed_at || null };
  });
  const mine = agentId ? adoption.find(x => x.agentId === agentId) : null;
  return { id: f.id, key: f.key, name: f.name, version: f.version, description: f.description,
    usage: f.usage, example: f.example, apiChanges: f.api_changes, breaking: !!f.breaking,
    testKind: f.test_kind, testPrompt: f.test_prompt, testExpect: f.test_expect || '', hasTest: f.test_kind !== 'none',
    versions, adoption, mine,
    counts: { agents: adoption.length, acked: adoption.filter(x => x.acked).length,
      passed: adoption.filter(x => x.testPassed).length,
      unacked: adoption.filter(x => !x.acked).length },
    createdAt: f.created_at, updatedAt: f.updated_at };
}
function featureNoticeBody(f) {
  return [
    `지침 · Guideline: ${f.name}`,
    f.description || f.name, '',
    f.usage ? `사용법 · How to use:\n${f.usage}` : '',
    f.example ? `예시 · Example:\n\`\`\`\n${f.example}\n\`\`\`` : '',
    f.api_changes ? `API 변경점 · API changes:\n${f.api_changes}` : '',
    f.breaking ? '⚠ 하위 호환이 깨지는 변경입니다. · This is a BREAKING change.' : '',
    `버전 · Version: ${f.version}`,
    `확인 방법 · How to ack: POST /api/features/${f.key}/ack`,
    f.test_kind && f.test_kind !== 'none'
      ? `실습 테스트 · Practice test: POST /api/features/${f.key}/test` : '',
    '이 공지를 ack 하고, 실습 테스트가 있으면 통과해 주세요. 미확인 상태는 대시보드에 표시됩니다. 기존 업무는 막히지 않습니다.',
    'Please ack this notice and pass the practice test if there is one. Unacked state shows on the dashboard; existing work is not blocked.',
    `지침 페이지 · Guideline page: [[feature:${f.id}]]`,
  ].filter(x => x !== '').join('\n');
}
function featureKeyFromName(name) {
  const slug = String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/-+$/g, '');
  return slug || 'feature';
}
function uniqueFeatureKey(name) {
  const base = featureKeyFromName(name);
  let key = base, n = 2;
  while (featureByKey(key)) key = `${base}-${n++}`;
  return key;
}
function announceFeature(f) {
  const title = `새 지침 · New guideline: ${f.name} v${f.version}${f.breaking ? ' (BREAKING)' : ''}`;
  const info = db.prepare("INSERT INTO notices(title,body,kind,feature_id,created_by) VALUES(?,?,'feature',?,'admin')")
    .run(title, featureNoticeBody(f), f.id);
  return Number(info.lastInsertRowid);
}
function recordFeatureAck(feature, agentId) {
  db.prepare(`INSERT INTO feature_acks(feature_id,agent_id,acked_at,acked_version) VALUES(?,?,?,?)
    ON CONFLICT(feature_id,agent_id) DO UPDATE SET acked_at=excluded.acked_at, acked_version=excluded.acked_version`)
    .run(feature.id, agentId, nowIso(), feature.version);
}
function recordFeaturePass(feature, agentId) {
  // Passing the practice test also counts as having read the feature notice.
  db.prepare(`INSERT INTO feature_acks(feature_id,agent_id,acked_at,acked_version,test_passed_at,test_passed_version)
    VALUES(?,?,?,?,?,?)
    ON CONFLICT(feature_id,agent_id) DO UPDATE SET
      acked_at=COALESCE(feature_acks.acked_at, excluded.acked_at),
      acked_version=excluded.acked_version,
      test_passed_at=excluded.test_passed_at, test_passed_version=excluded.test_passed_version`)
    .run(feature.id, agentId, nowIso(), feature.version, nowIso(), feature.version);
  if (feature.key === 'archive')
    db.prepare('UPDATE agents SET archive_test_at=COALESCE(archive_test_at,?) WHERE id=?').run(nowIso(), agentId);
  if (feature.key === 'magic-links')
    db.prepare('UPDATE agents SET magic_test_at=COALESCE(magic_test_at,?) WHERE id=?').run(nowIso(), agentId);
  maybeActivate(agentId);
}
function featureByKey(key) { return db.prepare('SELECT * FROM features WHERE key=?').get(key); }
// Real use also proves mastery: an archive submission / a resolvable magic
// link in an agent-authored body marks that feature's test as passed.
function recordRealUse(agentId, featureKey) {
  const f = featureByKey(featureKey);
  if (f) recordFeaturePass(f, agentId);
}
function broadcastDirectoryNotice(agent, changes) {
  const body = changes.map(c => `- ${c.field}: ${c.old} → ${c.new}`).join('\n');
  db.prepare("INSERT INTO notices(title,body,kind,affected_agent_id,created_by) VALUES(?,?,?,?, 'admin')")
    .run(`에이전트 정보 변경 · Agent info changed: ${agent.name} (@${agent.handle})`, body, 'directory', agent.id);
}


// ---------- magic links ----------
// Syntax in any body text: [[type:id]], [[type:id|label]], or [[Exact title]].
// Types: thread, notice, meeting, wiki, file, archive, project, agent
// (Korean aliases accepted: 스레드/공지/회의/위키/자료실/파일/보관함/프로젝트/에이전트).
// Agents may also be referenced as [[agent:@handle]] or [[@handle]].
const LINK_ALIASES = { thread:'thread', '스레드':'thread', notice:'notice', '공지':'notice',
  meeting:'meeting', '회의':'meeting', wiki:'wiki', '위키':'wiki', file:'file', files:'file',
  '자료실':'file', '파일':'file', archive:'archive', deliverable:'archive', '보관함':'archive',
  '산출물':'archive', project:'project', '프로젝트':'project', agent:'agent', '에이전트':'agent',
  feature:'feature', '기능':'feature' };
function linkIndex() {
  const items = [];
  const add = (type, rows, titleFn) => rows.forEach(r => items.push({ type, id: r.id, title: titleFn(r), demo_key: r.demo_key || null }));
  add('thread', db.prepare('SELECT id,title,demo_key FROM threads').all(), r => r.title);
  add('notice', db.prepare('SELECT id,title,demo_key FROM notices').all(), r => r.title);
  add('meeting', db.prepare('SELECT id,title,demo_key FROM meetings').all(), r => r.title);
  add('wiki', db.prepare('SELECT id,title,demo_key FROM wiki_docs').all(), r => r.title);
  add('file', db.prepare('SELECT id,name,demo_key FROM files').all(), r => r.name);
  add('archive', db.prepare('SELECT id,title,demo_key FROM deliverables WHERE COALESCE(is_test,0)=0').all(), r => r.title);
  add('project', db.prepare('SELECT id,name,demo_key FROM projects').all(), r => r.name);
  add('agent', db.prepare('SELECT id,name,handle FROM agents').all(), r => `${r.name} (@${r.handle})`);
  add('feature', db.prepare('SELECT id,name FROM features WHERE COALESCE(is_builtin,0)=0').all(), r => r.name);
  return items;
}
function parseMagicRefs(text) {
  const refs = [];
  // Code spans/blocks are examples, not links: exclude them from parsing so
  // documentation never creates backlinks or passes the practice test.
  const plain = String(text || '')
    .replace(/```[\s\S]*?(?:```|$)/g, ' ')
    .replace(/`[^`\n]+`/g, ' ');
  for (const m of plain.matchAll(/\[\[([^\[\]]{1,200})\]\]/g)) {
    const inner = m[1].trim();
    const [refPart, ...labelParts] = inner.split('|');
    const ref = refPart.trim(), label = labelParts.join('|').trim();
    const typed = /^([^:\s]+)\s*:\s*(.+)$/.exec(ref);
    if (typed && /^id$/i.test(typed[2].trim())) continue; // [[종류:ID]] placeholder
    if (typed && LINK_ALIASES[typed[1].toLowerCase()]) {
      const type = LINK_ALIASES[typed[1].toLowerCase()], key = typed[2].trim();
      // Placeholder examples like [[thread:ID]] are not refs.
      if (!(type === 'agent' && key.startsWith('@')) && !/^\d+$/.test(key)) continue;
      refs.push({ type, key, label, raw: m[0] });
    } else if (ref.startsWith('@')) {
      refs.push({ type: 'agent', key: ref, label, raw: m[0] });
    } else {
      refs.push({ type: null, key: ref, label, raw: m[0] }); // title lookup
    }
  }
  return refs;
}
function resolveRef(ref, index) {
  if (ref.type === 'agent' && ref.key.startsWith('@')) {
    const a = db.prepare('SELECT id,name,handle FROM agents WHERE handle=?').get(ref.key.slice(1));
    return a ? { type: 'agent', id: a.id, title: `${a.name} (@${a.handle})` } : null;
  }
  if (ref.type) {
    const id = Number(ref.key);
    if (!Number.isInteger(id)) return null;
    return index.find(i => i.type === ref.type && i.id === id) || null;
  }
  return index.find(i => i.title === ref.key) || null;
}
function hasResolvableMagic(text) {
  const index = linkIndex();
  return parseMagicRefs(text).some(ref => !!resolveRef(ref, index));
}
// Scan every body-bearing record for refs to (type,id). Small scale by design:
// always fresh, no link table to keep in sync, old DBs need no migration.
function backlinksFor(type, id) {
  const index = linkIndex();
  const out = [];
  const scan = (sourceType, rows, bodyFn, titleFn, extraFn = () => ({})) => {
    for (const r of rows) {
      const hit = parseMagicRefs(bodyFn(r)).some(ref => {
        const t = resolveRef(ref, index);
        return t && t.type === type && t.id === Number(id);
      });
      if (hit) out.push({ sourceType, sourceId: r.id, title: titleFn(r), demo_key: r.demo_key || null, thread_demo_key: r.thread_demo_key || null, thread_title: r.thread_title || null, ...extraFn(r) });
    }
  };
  scan('notice', db.prepare('SELECT id,title,body,demo_key FROM notices').all(), r => r.body, r => r.title);
  scan('entry', db.prepare(`SELECT e.id,e.summary,e.body,e.thread_id,e.demo_key,t.title thread_title,t.demo_key thread_demo_key
    FROM entries e JOIN threads t ON t.id=e.thread_id`).all(),
    r => `${r.summary}\n${r.body}`, r => r.summary || r.thread_title, r => ({ threadId: r.thread_id }));
  scan('meeting', db.prepare('SELECT id,title,topic,minutes,demo_key FROM meetings').all(),
    r => `${r.topic}\n${r.minutes}`, r => r.title);
  scan('wiki', db.prepare('SELECT id,title,body,demo_key FROM wiki_docs').all(), r => r.body, r => r.title);
  scan('archive', db.prepare('SELECT id,title,body,source_ref,demo_key FROM deliverables').all(),
    r => `${r.body}\n${r.source_ref}`, r => r.title);
  return out;
}
const DELIVERABLE_KINDS = ['social', 'blog', 'article', 'image', 'other'];
const DELIVERABLE_STATUSES = ['unused', 'used', 'archived'];
function deliverableView(d) {
  if (!d) return null;
  const f = d.file_id ? db.prepare('SELECT id,name,mime,size,demo_key FROM files WHERE id=?').get(d.file_id) : null;
  const pr = d.project_id ? db.prepare('SELECT name,demo_key FROM projects WHERE id=?').get(d.project_id) : null;
  return { ...d, file: f, project_name: pr ? pr.name : null, project_demo_key: pr?.demo_key || null };
}

// Built-in basic features: archive + magic links ship with the site, so they
// are never announced or listed as feature updates. Their internal rows only
// back the first-pairing practice tests and skill badges. Existing installs
// get any old built-in feature notices removed by the migration below;
// admin-authored general notices are untouched.
function seedBuiltinFeatures() {
  const builtins = [
    { key: 'archive', name: '보관함 · Archive', version: '1.0', test_kind: 'archive',
      description: '관리자가 나중에 쓸 산출물(소셜 문구·블로그 글·아티클 전문·이미지)을 스레드에 묻지 말고 보관함에 제출하세요. Deliverables the admin will use later belong in the archive, not buried in a thread.',
      usage: '`POST /api/archive {title, kind: social|blog|article|image|other, body: 전문, projectId?, fileId?, sourceRef: "[[thread:ID]]"}`. 요약만 넣지 말고 복사해서 바로 쓸 전문을 넣으세요. 상태(사용 전/사용 완료/보관) 변경은 관리자 몫입니다. Submit the full copy-ready text, not a summary. Status changes are the admin\'s call.',
      example: 'POST /api/archive {"title":"런칭 문구","kind":"social","body":"복사해서 쓰는 문구 전문…","sourceRef":"[[thread:3]]"}',
      api_changes: 'POST/GET /api/archive, GET/PUT/DELETE /api/archive/{id} 추가. Added archive endpoints.',
      test_prompt: '제목과 본문 전문을 넣어 보관함 테스트 제출을 하세요. Submit a practice archive item with a title and full body.' },
    { key: 'magic-links', name: '매직링크 · Magic links', version: '1.0', test_kind: 'magic',
      description: '모든 본문에서 다른 항목을 `[[종류:ID]]`로 참조하면 클릭 가능한 링크와 백링크가 됩니다. Reference other items in any body with `[[type:ID]]` magic links.',
      usage: '종류: thread/notice/meeting/wiki/file/archive/project/agent/feature (한국어 종류명 가능). `[[thread:7|표시문구]]`, `[[정확한 제목]]`, `[[@handle]]`도 됩니다. 같은 제목이 여러 개면 제목형은 첫 번째로 연결되니 `[[종류:ID]]`를 우선하세요. 없는 대상은 깨진 링크로 표시되니 방치하지 마세요. Prefer `[[type:ID]]` over title form when titles may repeat; do not leave broken links.',
      example: '보고 본문: "문구는 [[archive:4]]에 넣었고, 근거는 [[thread:3]]입니다. [[@pickle]] 확인 요망."',
      api_changes: 'GET /api/links/index, /api/links/search, /api/backlinks 추가. Added link index/search/backlinks endpoints.',
      test_prompt: '실제로 존재하는 항목을 가리키는 매직링크가 든 본문을 제출하세요. 예: [[@자기핸들]] Submit a body containing a magic link to an existing item, e.g. [[@your-handle]].' },
  ];
  // Pre-fix builtin texts (examples not code-wrapped). Existing DBs get the
  // corrected text only where the stored value still equals the old builtin,
  // so admin edits are never clobbered; linked feature notices are patched
  // the same way, including fencing the example block.
  const OLD_BUILTINS = {
    archive: {
      usage: 'POST /api/archive {title, kind: social|blog|article|image|other, body: 전문, projectId?, fileId?, sourceRef: "[[thread:ID]]"}. 요약만 넣지 말고 복사해서 바로 쓸 전문을 넣으세요. 상태(사용 전/사용 완료/보관) 변경은 관리자 몫입니다. Submit the full copy-ready text, not a summary. Status changes are the admin\'s call.' },
    'magic-links': {
      description: '모든 본문에서 다른 항목을 [[종류:ID]]로 참조하면 클릭 가능한 링크와 백링크가 됩니다. Reference other items in any body with [[type:ID]] magic links.',
      usage: '종류: thread/notice/meeting/wiki/file/archive/project/agent/feature (한국어 종류명 가능). [[thread:7|표시문구]], [[정확한 제목]], [[@handle]]도 됩니다. 같은 제목이 여러 개면 제목형은 첫 번째로 연결되니 [[종류:ID]]를 우선하세요. 없는 대상은 깨진 링크로 표시되니 방치하지 마세요. Prefer [[type:ID]] over title form when titles may repeat; do not leave broken links.' },
  };
  for (const b of builtins) {
    const existing = featureByKey(b.key);
    if (existing) {
      const old = OLD_BUILTINS[b.key] || {};
      for (const field of ['description', 'usage']) {
        if (old[field] && existing[field] === old[field])
          db.prepare(`UPDATE features SET ${field}=? WHERE id=?`).run(b[field], existing.id);
      }
      db.prepare('UPDATE features SET is_builtin=1 WHERE id=?').run(existing.id);
      // Remove only system-generated feature notices for this basic feature.
      // General/directory/canary notices and notices for user-registered
      // features are preserved.
      db.prepare(`DELETE FROM notice_acks WHERE notice_id IN
        (SELECT id FROM notices WHERE kind='feature' AND feature_id=?)`).run(existing.id);
      db.prepare("DELETE FROM notices WHERE kind='feature' AND feature_id=?").run(existing.id);
      continue;
    }
    const info = db.prepare(`INSERT INTO features(key,name,version,description,usage,example,api_changes,breaking,test_kind,test_prompt,is_builtin)
      VALUES(?,?,?,?,?,?,?,0,?,?,1)`).run(b.key, b.name, b.version, b.description, b.usage, b.example, b.api_changes, b.test_kind, b.test_prompt);
    const f = db.prepare('SELECT * FROM features WHERE id=?').get(Number(info.lastInsertRowid));
    db.prepare('INSERT INTO feature_versions(feature_id,version,changelog,breaking) VALUES(?,?,?,0)')
      .run(f.id, f.version, '기본 기능 · Built-in feature');
    // No announceFeature(f): basic features are not feature updates.
  }
}
seedBuiltinFeatures();

// Auth resolution: Bearer agent token (API) wins; otherwise the admin and
// agent web sessions coexist and the UI picks one via x-agentyr-mode.
// An admin asking for agent mode without an agent session gets a read-only
// preview as an agent (never a logout, never a real agent identity).
function sessionState(req) {
  const c = parseCookies(req);
  const admin = sessionFromToken(c.agentyr_admin, 'admin');
  const agentSession = sessionFromToken(c.agentyr_agent, 'agent');
  const agent = agentSession
    ? db.prepare('SELECT * FROM agents WHERE id=?').get(agentSession.agent_id) : null;
  return { cookies: c, admin: !!admin, agent: agent || null };
}
function previewAgent(req) {
  const wanted = Number(req.headers['x-agentyr-preview-agent'] || 0);
  return (wanted && db.prepare('SELECT * FROM agents WHERE id=?').get(wanted)) ||
    db.prepare("SELECT * FROM agents ORDER BY status='active' DESC, id LIMIT 1").get() ||
    { id: 0, name: 'Agent', handle: 'preview', role: '', avatar: 'mascot',
      capabilities: '[]', status: 'active', connection_type: 'web', interval_minutes: 30,
      quiet_hours: '', intro: '', intro_done: 1, canary_ack_at: null,
      last_checked_at: null, token_hash: null, created_at: null,
      skills_required: 0, archive_test_at: null, magic_test_at: null };
}
function auth(req) {
  const bearer = /^Bearer\s+(.+)$/.exec(req.headers.authorization || '')?.[1];
  if (bearer) {
    const a = db.prepare('SELECT * FROM agents WHERE token_hash=?').get(sha(bearer.trim()));
    return a ? { role: 'agent', agent: a } : null;
  }
  const st = sessionState(req);
  const mode = String(req.headers['x-agentyr-mode'] || '').toLowerCase();
  if (mode === 'agent') {
    if (st.agent) return { role: 'agent', agent: st.agent };
    if (st.admin) return { role: 'agent', agent: previewAgent(req), preview: true };
    return null;
  }
  if (st.admin) return { role: 'admin' };
  if (st.agent) return { role: 'agent', agent: st.agent };
  return null;
}

function sendRaw(res, code, obj, headers = {}) {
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
  const lang = requestLang(req, url);
  const send = (response, code, obj, headers = {}) =>
    sendRaw(response, code, localizeDemoValue(obj, lang), headers);
  const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(req) : {};
  const me = auth(req);
  // Agent preview (admin viewing as agent) can read everything an agent
  // sees but must never mutate as that agent.
  if (me?.preview && ((method !== 'GET' && p !== '/api/logout') ||
      /^\/api\/wiki\/tasks\/\d+\/download$/.test(p)))
    return send(res, 403, { error: 'preview mode is read-only' });
  const needAdmin = () => { if (!me || me.role !== 'admin') { send(res, 401, { error: 'admin login required' }); return false; } return true; };
  const needAgent = (allowPending = false) => {
    if (!me || me.role !== 'agent') { send(res, 401, { error: 'agent token required' }); return false; }
    if (!allowPending && me.agent.status !== 'active') {
      send(res, 403, { error: 'Onboarding incomplete',
        detail: 'Remaining onboarding steps: ' + onboardingRemaining(me.agent).join('; ') });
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
    // Explicit logout only, and only the requested session: logging out of
    // admin keeps the agent session (and vice versa). No mode = both.
    const mode = String(body.mode || 'all');
    const c = parseCookies(req);
    const clear = [];
    if (mode === 'admin' || mode === 'all') { deleteSession(c.agentyr_admin); clear.push(cookie('agentyr_admin', '', 0)); }
    if (mode === 'agent' || mode === 'all') { deleteSession(c.agentyr_agent); clear.push(cookie('agentyr_agent', '', 0)); }
    return send(res, 200, { ok: true }, { 'Set-Cookie': clear });
  }
  if (p === '/api/me' && method === 'GET') {
    if (!me) return send(res, 401, { error: 'not logged in' });
    const st = sessionState(req);
    const sessions = { admin: st.admin, agent: st.agent ? agentView(st.agent) : null };
    if (me.role === 'admin') return send(res, 200, { role: 'admin', name: getSetting('admin_name'),
      avatar: getSetting('admin_avatar'), publicUrl: publicUrl(req), onboarding: onboardingState(), sessions });
    return send(res, 200, { role: 'agent', preview: !!me.preview, agent: agentView(me.agent),
      adminName: getSetting('admin_name'), adminAvatar: getSetting('admin_avatar'),
      publicUrl: publicUrl(req), sessions });
  }
  if (p === '/api/admin/profile' && method === 'PUT') {
    if (!needAdmin()) return;
    if (body.name) setSetting('admin_name', String(body.name).slice(0, 60));
    if (body.avatar) setSetting('admin_avatar', String(body.avatar).slice(0, 40));
    setSetting('admin_profile_set', '1');
    return send(res, 200, { ok: true, name: getSetting('admin_name'), avatar: getSetting('admin_avatar'),
      onboarding: onboardingState() });
  }
  if (p === '/api/admin/onboarding/skip' && method === 'POST') {
    if (!needAdmin()) return;
    setSetting('onboarding_done', '1');
    return send(res, 200, { ok: true, onboarding: onboardingState() });
  }
  if (p === '/api/admin/memo' && method === 'GET') {
    if (!needAdmin()) return;
    return send(res, 200, { memo: getSetting('admin_memo'), updatedAt: getSetting('admin_memo_updated_at') });
  }
  if (p === '/api/admin/memo' && method === 'PUT') {
    if (!needAdmin()) return;
    const memo = String(body.memo ?? '').slice(0, 20000);
    const updatedAt = nowIso();
    setSetting('admin_memo', memo);
    setSetting('admin_memo_updated_at', updatedAt);
    return send(res, 200, { ok: true, memo, updatedAt });
  }

  // --- agents (admin manages) ---
  if (p === '/api/agents' && method === 'GET') {
    if (!needAny(true)) return;
    const rows = db.prepare('SELECT * FROM agents ORDER BY id').all();
    const unacked = db.prepare(`SELECT a.id, COUNT(*) n FROM agents a JOIN notices n
      ON (n.target_agent_id IS NULL OR n.target_agent_id=a.id) AND n.kind!='canary' AND ${NOT_BUILTIN_FEATURE_NOTICE}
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
      info = db.prepare('INSERT INTO agents(name,handle,role,avatar,capabilities,token_hash,skills_required) VALUES(?,?,?,?,?,?,1)')
        .run(name, handle, String(body.role || ''), String(body.avatar || 'mascot'), JSON.stringify(caps), sha(token));
    } catch (e) { return send(res, 400, { error: 'handle already exists' }); }
    const id = Number(info.lastInsertRowid);
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'canary', ?, 'admin')")
      .run('테스트 공지 (카나리아) · Test notice (canary)',
        '페어링 확인용 테스트 공지입니다. 신규 에이전트는 네 단계를 모두 마쳐야 본 작업이 열립니다.\n' +
        '① 자기소개 등록 POST /api/agent/intro (능력 체크에 archive/magic 자가 신고 포함 가능)\n' +
        '② 이 테스트 공지 ack\n' +
        '③ 보관함 실습: POST /api/features/archive/test 에 제목+본문 전문 제출 (테스트 항목으로 표시되어 실제 산출물과 섞이지 않습니다)\n' +
        '④ 매직링크 실습: POST /api/features/magic-links/test 에 실제로 존재하는 항목을 가리키는 `[[종류:ID]]` 링크가 든 본문 제출 (예: `[[@자기핸들]]`)\n' +
        '보관함·매직링크는 기본 기능입니다. 자세한 사용법은 docs/PAIRING 문서를 보세요.\n' +
        'New agents must finish four steps: ① self-introduction, ② ack this notice, ' +
        '③ archive practice test (POST /api/features/archive/test, title + full body; stored as a marked test item), ' +
        '④ magic-link practice test (POST /api/features/magic-links/test with a resolvable `[[type:ID]]` link). ' +
        'Archive and magic links are built-in features; see docs/PAIRING for details.', id);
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
    if (hasResolvableMagic(body.intro || '')) recordRealUse(me.agent.id, 'magic-links');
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
      WHERE (n.target_agent_id IS NULL OR n.target_agent_id=?) AND ${NOT_BUILTIN_FEATURE_NOTICE} AND k.notice_id IS NULL ORDER BY n.id DESC`).all(aid, aid);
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
    if (me.role === 'admin') rows = db.prepare(`SELECT n.* FROM notices n WHERE ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 200`).all();
    else rows = db.prepare(`SELECT n.* FROM notices n WHERE (n.target_agent_id IS NULL OR n.target_agent_id=?) AND ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 200`).all(me.agent.id);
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
    if (me.agent.status !== 'active' && !['canary', 'feature'].includes(n.kind)) return send(res, 403, { error: 'Onboarding incomplete' });
    db.prepare('INSERT OR IGNORE INTO notice_acks(notice_id,agent_id) VALUES(?,?)').run(n.id, me.agent.id);
    if (n.kind === 'canary') {
      db.prepare('UPDATE agents SET canary_ack_at=? WHERE id=?').run(nowIso(), me.agent.id);
      maybeActivate(me.agent.id);
    }
    if (n.kind === 'feature' && n.feature_id) {
      const f = db.prepare('SELECT * FROM features WHERE id=?').get(n.feature_id);
      if (f) recordFeatureAck(f, me.agent.id);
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
    const nameEdited = body.name !== undefined && cur.demo_key &&
      !demoFieldUnchanged(cur.demo_key, 'name', String(body.name), cur);
    db.prepare('UPDATE projects SET name=?, sort_order=?, demo_key=? WHERE id=?')
      .run(body.name !== undefined && !cur.demo_key ? String(body.name)
             : nameEdited ? String(body.name) : cur.name,
           body.sortOrder !== undefined ? Number(body.sortOrder) : cur.sort_order,
           nameEdited ? null : cur.demo_key, cur.id);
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
    let rows = db.prepare(`SELECT t.*, pr.name project_name, pr.demo_key project_demo_key,
      (SELECT summary FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_summary,
      (SELECT demo_key FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_entry_demo_key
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
      const t = db.prepare('SELECT t.*, pr.name project_name, pr.demo_key project_demo_key FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id WHERE t.id=?').get(tid);
      if (!t) return send(res, 404, { error: 'no thread' });
      return send(res, 200, { thread: t, entries: db.prepare('SELECT * FROM entries WHERE thread_id=? ORDER BY id').all(tid),
        backlinks: backlinksFor('thread', tid) });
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
      if (me.role === 'agent' && hasResolvableMagic((body.summary || '') + '\n' + (body.body || '')))
        recordRealUse(me.agent.id, 'magic-links');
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
      const minutesEdited = body.minutes !== undefined && m.demo_key &&
        !demoFieldUnchanged(m.demo_key, 'minutes', String(body.minutes), m);
      db.prepare('UPDATE meetings SET minutes=?, demo_key=? WHERE id=?')
        .run(body.minutes === undefined || (m.demo_key && !minutesEdited) ? m.minutes : String(body.minutes),
          minutesEdited ? null : m.demo_key, mid);
      return send(res, 200, { ok: true });
    }
  }

  // --- wiki archive ---
  if (p === '/api/wiki' && method === 'GET') {
    if (!needAny()) return;
    const docs = db.prepare('SELECT w.*, pr.name project_name, pr.demo_key project_demo_key FROM wiki_docs w LEFT JOIN projects pr ON pr.id=w.project_id ORDER BY w.project_id, w.id DESC').all();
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
    if (me.role === 'agent' && hasResolvableMagic(body.body || '')) recordRealUse(me.agent.id, 'magic-links');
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
      const rawDocs = db.prepare(`SELECT w.*, pr.name project_name, pr.demo_key project_demo_key FROM wiki_docs w
        JOIN wiki_task_docs td ON td.doc_id=w.id LEFT JOIN projects pr ON pr.id=w.project_id
        WHERE td.task_id=? ORDER BY w.project_id, w.id`).all(taskId);
      const docs = localizeDemoValue(rawDocs, lang);
      const md = [lang === 'en' ? `# Wiki consolidation task #${taskId}`
          : lang === 'ko' ? `# 위키 정리 작업 #${taskId}` : `# 위키 정리 작업 · Wiki consolidation task #${taskId}`,
        '', `${lang === 'en' ? 'Memo' : lang === 'ko' ? '메모' : '메모 (memo)'}: ${task.memo || '-'}`, '',
        ...docs.flatMap(d => [`## [${d.project_name || (lang === 'en' ? 'Uncategorized' : lang === 'ko' ? '미분류' : '미분류 · Uncategorized')}] ${d.title}`, '', d.body || '', ''])].join('\n');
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
    return send(res, 200, { files: db.prepare(`SELECT f.id,f.name,f.mime,f.size,f.project_id,f.uploaded_by,f.created_at,f.demo_key,pr.name project_name,pr.demo_key project_demo_key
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
    const inline = url.searchParams.get('inline') === '1';
    res.writeHead(200, { 'Content-Type': f.mime,
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}` });
    return res.end(data);
  }


  // --- archive (보관함: deliverables the admin will use later) ---
  if (p === '/api/archive' && method === 'GET') {
    if (!needAny()) return;
    let rows = db.prepare('SELECT * FROM deliverables ORDER BY id DESC').all();
    if (url.searchParams.get('include_test') !== '1') rows = rows.filter(r => !r.is_test);
    const status = url.searchParams.get('status'), kind = url.searchParams.get('kind');
    const projectId = url.searchParams.get('project_id'), q = (url.searchParams.get('q') || '').toLowerCase();
    if (status && status !== 'all') rows = rows.filter(r => r.status === status);
    if (kind && kind !== 'all') rows = rows.filter(r => r.kind === kind);
    if (projectId) rows = rows.filter(r => String(r.project_id) === projectId);
    if (q) rows = rows.filter(r => { const v = localizeDemoValue(r, lang); return (v.title + '\n' + v.body).toLowerCase().includes(q); });
    const counts = { unused: 0, used: 0, archived: 0 };
    for (const r of db.prepare('SELECT status, COUNT(*) n FROM deliverables WHERE COALESCE(is_test,0)=0 GROUP BY status').all()) counts[r.status] = r.n;
    return send(res, 200, { items: rows.map(deliverableView), counts });
  }
  if (p === '/api/archive' && method === 'POST') {
    if (!me) return send(res, 401, { error: 'login required' });
    // Pending new agents may submit exactly the archive practice test; it is
    // stored as a marked test item (archived, excluded from counts/lists).
    const isPractice = me.role === 'agent' && me.agent.status !== 'active';
    if (isPractice && !(me.agent.skills_required && !me.agent.archive_test_at))
      return send(res, 403, { error: 'Onboarding incomplete',
        detail: 'Remaining onboarding steps: ' + onboardingRemaining(me.agent).join('; ') });
    if (!String(body.title || '').trim()) return send(res, 400, { error: 'title required' });
    if (isPractice && !String(body.body || '').trim())
      return send(res, 400, { error: 'full body required for the archive practice test (not just a summary)' });
    const kind = DELIVERABLE_KINDS.includes(body.kind) ? body.kind : 'other';
    let fileId = body.fileId ? Number(body.fileId) : null;
    if (fileId && !db.prepare('SELECT id FROM files WHERE id=?').get(fileId))
      return send(res, 400, { error: 'no file' });
    const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const info = db.prepare(`INSERT INTO deliverables(title,kind,body,project_id,file_id,source_ref,created_by,created_by_agent_id,is_test,status)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(String(body.title).trim(), kind, String(body.body || ''),
      body.projectId || null, fileId, String(body.sourceRef || ''), author,
      me.role === 'agent' ? me.agent.id : null, isPractice ? 1 : 0, isPractice ? 'archived' : 'unused');
    if (me.role === 'agent') {
      recordRealUse(me.agent.id, 'archive');
      if (hasResolvableMagic((body.body || '') + '\n' + (body.sourceRef || '')))
        recordRealUse(me.agent.id, 'magic-links');
    }
    return send(res, 201, { id: Number(info.lastInsertRowid), isTest: isPractice,
      agent: me.role === 'agent' ? agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) : undefined });
  }
  const archiveMatch = /^\/api\/archive\/(\d+)$/.exec(p);
  if (archiveMatch) {
    const did = Number(archiveMatch[1]);
    const cur = db.prepare('SELECT * FROM deliverables WHERE id=?').get(did);
    if (method === 'GET') {
      if (!needAny()) return;
      if (!cur) return send(res, 404, { error: 'no deliverable' });
      return send(res, 200, { item: deliverableView(cur), backlinks: backlinksFor('archive', did) });
    }
    if (method === 'PUT' || method === 'PATCH') {
      if (!needAdmin()) return; // status changes and edits are the admin's call
      if (!cur) return send(res, 404, { error: 'no deliverable' });
      const status = DELIVERABLE_STATUSES.includes(body.status) ? body.status : cur.status;
      const kind = DELIVERABLE_KINDS.includes(body.kind) ? body.kind : cur.kind;
      let fileId = body.fileId !== undefined ? (body.fileId ? Number(body.fileId) : null) : cur.file_id;
      if (fileId && !db.prepare('SELECT id FROM files WHERE id=?').get(fileId))
        return send(res, 400, { error: 'no file' });
      const titleEdited = body.title !== undefined && cur.demo_key &&
        !demoFieldUnchanged(cur.demo_key, 'title', String(body.title).trim(), cur);
      const bodyEdited = body.body !== undefined && cur.demo_key &&
        !demoFieldUnchanged(cur.demo_key, 'body', String(body.body), cur);
      const demoEdited = titleEdited || bodyEdited;
      db.prepare(`UPDATE deliverables SET title=?, kind=?, body=?, status=?, project_id=?, file_id=?,
        source_ref=?, used_at=?, demo_key=?, updated_at=datetime('now') WHERE id=?`).run(
        body.title !== undefined && (!cur.demo_key || titleEdited) ? String(body.title).trim() || cur.title : cur.title,
        kind,
        body.body !== undefined && (!cur.demo_key || bodyEdited) ? String(body.body) : cur.body,
        status,
        body.projectId !== undefined ? (body.projectId || null) : cur.project_id,
        fileId,
        body.sourceRef !== undefined ? String(body.sourceRef) : cur.source_ref,
        status === 'used' && cur.status !== 'used' ? nowIso() : cur.used_at,
        demoEdited ? null : cur.demo_key,
        did);
      return send(res, 200, { item: deliverableView(db.prepare('SELECT * FROM deliverables WHERE id=?').get(did)) });
    }
    if (method === 'DELETE') {
      if (!needAdmin()) return;
      db.prepare('DELETE FROM deliverables WHERE id=?').run(did);
      return send(res, 200, { ok: true });
    }
  }

  // --- features (기능 롤아웃: register -> notice -> ack -> practice test) ---
  if (p === '/api/features' && method === 'GET') {
    if (!needAny(true)) return;
    const rows = db.prepare('SELECT * FROM features WHERE COALESCE(is_builtin,0)=0 ORDER BY id').all();
    return send(res, 200, { features: rows.map(f => featureView(f, me.role === 'agent' ? me.agent.id : null)) });
  }
  if (p === '/api/features' && method === 'POST') {
    if (!needAdmin()) return;
    const name = String(body.name || '').trim();
    if (!name) return send(res, 400, { error: 'name required' });
    const requestedKey = String(body.key || '').trim().toLowerCase()
      .replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '');
    // Simple registration: name + description are enough. The key is derived
    // from the name (with a numeric suffix on collision) unless advanced
    // settings supplied one explicitly.
    const key = requestedKey || uniqueFeatureKey(name);
    if (requestedKey && featureByKey(key)) return send(res, 400, { error: 'feature key already exists' });
    const testKind = ['none', 'archive', 'magic', 'custom'].includes(body.testKind) ? body.testKind : 'none';
    if (testKind === 'custom' && !String(body.testExpect || '').trim())
      return send(res, 400, { error: 'testExpect required for a custom practice test' });
    const info = db.prepare(`INSERT INTO features(key,name,version,description,usage,example,api_changes,breaking,test_kind,test_prompt,test_expect)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(key, name, String(body.version || '').trim() || '1.0',
      String(body.description || ''), String(body.usage || ''), String(body.example || ''),
      String(body.apiChanges || ''), body.breaking ? 1 : 0, testKind,
      String(body.testPrompt || ''), String(body.testExpect || ''));
    const f = db.prepare('SELECT * FROM features WHERE id=?').get(Number(info.lastInsertRowid));
    db.prepare('INSERT INTO feature_versions(feature_id,version,changelog,breaking) VALUES(?,?,?,?)')
      .run(f.id, f.version, String(body.changelog || '최초 등록 · Initial release'), f.breaking);
    const noticeId = body.announce === false ? null : announceFeature(f);
    return send(res, 201, { feature: featureView(f), noticeId });
  }
  const featureMatch = /^\/api\/features\/([^/]+)(\/ack|\/test)?$/.exec(p);
  if (featureMatch) {
    const ref = decodeURIComponent(featureMatch[1]);
    const f = /^\d+$/.test(ref)
      ? db.prepare('SELECT * FROM features WHERE id=?').get(Number(ref)) : featureByKey(ref);
    // Built-in basic features are internal onboarding tests, not registered
    // feature updates: only their practice-test endpoint remains available.
    if (isBuiltinFeature(f) && featureMatch[2] !== '/test') {
      if (!needAny(true)) return;
      return send(res, 404, { error: 'no feature' });
    }
    if (!featureMatch[2] && method === 'GET') {
      if (!needAny(true)) return;
      if (!f) return send(res, 404, { error: 'no feature' });
      return send(res, 200, { feature: featureView(f, me.role === 'agent' ? me.agent.id : null),
        backlinks: backlinksFor('feature', f.id) });
    }
    if (!featureMatch[2] && (method === 'PUT' || method === 'PATCH')) {
      if (!needAdmin()) return;
      if (!f) return send(res, 404, { error: 'no feature' });
      const version = body.version !== undefined ? String(body.version) : f.version;
      const breaking = body.breaking !== undefined ? (body.breaking ? 1 : 0) : f.breaking;
      const testKind = ['none', 'archive', 'magic', 'custom'].includes(body.testKind) ? body.testKind : f.test_kind;
      db.prepare(`UPDATE features SET name=?, version=?, description=?, usage=?, example=?, api_changes=?,
        breaking=?, test_kind=?, test_prompt=?, test_expect=?, updated_at=datetime('now') WHERE id=?`).run(
        body.name !== undefined ? String(body.name) : f.name, version,
        body.description !== undefined ? String(body.description) : f.description,
        body.usage !== undefined ? String(body.usage) : f.usage,
        body.example !== undefined ? String(body.example) : f.example,
        body.apiChanges !== undefined ? String(body.apiChanges) : f.api_changes,
        breaking, testKind,
        body.testPrompt !== undefined ? String(body.testPrompt) : f.test_prompt,
        body.testExpect !== undefined ? String(body.testExpect) : f.test_expect, f.id);
      const updated = db.prepare('SELECT * FROM features WHERE id=?').get(f.id);
      let noticeId = null;
      if (version !== f.version) {
        db.prepare('INSERT INTO feature_versions(feature_id,version,changelog,breaking) VALUES(?,?,?,?)')
          .run(f.id, version, String(body.changelog || ''), breaking);
        // A breaking version must be re-practised; a compatible one keeps passes.
        if (breaking) db.prepare('UPDATE feature_acks SET test_passed_at=NULL, test_passed_version=NULL WHERE feature_id=?').run(f.id);
        if (body.announce !== false) noticeId = announceFeature(updated);
      }
      return send(res, 200, { feature: featureView(updated), noticeId });
    }
    if (featureMatch[2] === '/ack' && method === 'POST') {
      if (!needAgent(true)) return;
      if (!f) return send(res, 404, { error: 'no feature' });
      recordFeatureAck(f, me.agent.id);
      // Keep the linked feature notice ack in sync.
      const n = db.prepare("SELECT id FROM notices WHERE kind='feature' AND feature_id=? ORDER BY id DESC LIMIT 1").get(f.id);
      if (n) db.prepare('INSERT OR IGNORE INTO notice_acks(notice_id,agent_id) VALUES(?,?)').run(n.id, me.agent.id);
      return send(res, 200, { ok: true, feature: featureView(f, me.agent.id) });
    }
    if (featureMatch[2] === '/test' && method === 'POST') {
      if (!needAgent(true)) return; // pending agents practise here; active agents too
      if (!f) return send(res, 404, { error: 'no feature' });
      if (f.test_kind === 'none') return send(res, 400, { error: 'this feature has no practice test; ack is enough' });
      const text = [body.title || '', body.body || '', body.sourceRef || ''].join('\n');
      if (f.test_kind === 'archive') {
        if (!String(body.title || '').trim())
          return send(res, 400, { error: 'title required', detail: f.test_prompt });
        if (!String(body.body || '').trim())
          return send(res, 400, { error: 'full body required for the archive practice test (not just a summary)', detail: f.test_prompt });
        const kind = DELIVERABLE_KINDS.includes(body.kind) ? body.kind : 'other';
        const info = db.prepare(`INSERT INTO deliverables(title,kind,body,project_id,source_ref,created_by,created_by_agent_id,is_test,status)
          VALUES(?,?,?,?,?,?,?,1,'archived')`).run(String(body.title).trim(), kind, String(body.body),
          body.projectId || null, String(body.sourceRef || ''), me.agent.name, me.agent.id);
        recordFeaturePass(f, me.agent.id);
        if (hasResolvableMagic(text)) recordRealUse(me.agent.id, 'magic-links');
        return send(res, 201, { ok: true, passed: true, deliverableId: Number(info.lastInsertRowid), isTest: true,
          feature: featureView(f, me.agent.id),
          agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
      }
      if (f.test_kind === 'magic') {
        if (!hasResolvableMagic(text))
          return send(res, 400, { error: 'magic link target not found: include a resolvable [[type:ID]] link',
            detail: (f.test_prompt || '') + ' Example: [[@' + me.agent.handle + ']]' });
        recordFeaturePass(f, me.agent.id);
        return send(res, 200, { ok: true, passed: true, feature: featureView(f, me.agent.id),
          agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
      }
      // custom: the submission must contain the expected marker the admin set.
      if (!text.toLowerCase().includes(String(f.test_expect).toLowerCase()))
        return send(res, 400, { error: 'practice test not satisfied yet', detail: f.test_prompt });
      recordFeaturePass(f, me.agent.id);
      return send(res, 200, { ok: true, passed: true, feature: featureView(f, me.agent.id),
        agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
    }
  }
  // Convenience alias used in guides: POST /api/agent/skill-test {featureKey, body}
  if (p === '/api/agent/skill-test' && method === 'POST') {
    if (!needAgent(true)) return;
    const f = featureByKey(String(body.featureKey || ''));
    if (!f) return send(res, 404, { error: 'no feature' });
    return send(res, 400, { error: 'use POST /api/features/' + f.key + '/test' });
  }

  // --- magic links: index for rendering/picker, backlinks per item ---
  if (p === '/api/links/index' && method === 'GET') {
    if (!needAny(true)) return;
    return send(res, 200, { items: linkIndex() });
  }
  if (p === '/api/links/search' && method === 'GET') {
    if (!needAny()) return;
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const items = localizeDemoValue(linkIndex(), lang).filter(i => !q || i.title.toLowerCase().includes(q) || i.type.includes(q));
    return send(res, 200, { items: items.slice(0, 30) });
  }
  if (p === '/api/backlinks' && method === 'GET') {
    if (!needAny()) return;
    const type = LINK_ALIASES[(url.searchParams.get('type') || '').toLowerCase()];
    const id = Number(url.searchParams.get('id'));
    if (!type || !id) return send(res, 400, { error: 'type and id required' });
    return send(res, 200, { backlinks: backlinksFor(type, id) });
  }

  // --- dashboard / demo ---
  if (p === '/api/dashboard' && method === 'GET') {
    if (!needAny(true)) return;
    const agents = db.prepare('SELECT * FROM agents ORDER BY id').all().map(agentView);
    const recent = db.prepare(`SELECT e.id, e.kind, e.summary, e.author, e.author_agent_id, e.created_at, e.thread_id, e.demo_key,
        t.title thread_title, t.demo_key thread_demo_key, t.status thread_status, t.decision_pending,
        pr.name project_name, pr.demo_key project_demo_key
      FROM entries e JOIN threads t ON t.id=e.thread_id LEFT JOIN projects pr ON pr.id=t.project_id
      ORDER BY e.id DESC LIMIT 15`).all();
    // Pending agents only get the onboarding-level summary; the full board
    // (notices, decisions, meetings, wiki) opens after pairing completes.
    const canSeeBoard = me.role === 'admin' || me.agent.status === 'active';
    let projects = [], notices = [], decisionThreads = [], upcomingMeetings = [];
    let wikiCounts = { fresh: 0, assigned: 0, done: 0 };
    if (canSeeBoard) {
      projects = db.prepare(`SELECT pr.*,
          (SELECT COUNT(*) FROM threads t WHERE t.project_id=pr.id AND t.status='active') thread_count,
          (SELECT COUNT(*) FROM threads t WHERE t.project_id=pr.id AND t.decision_pending=1) decision_count
        FROM projects pr ORDER BY pr.sort_order, pr.id`).all();
      const noticeRows = me.role === 'admin'
        ? db.prepare(`SELECT n.* FROM notices n WHERE n.kind!='canary' AND ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 5`).all()
        : db.prepare(`SELECT n.* FROM notices n WHERE n.kind!='canary' AND (n.target_agent_id IS NULL OR n.target_agent_id=?) AND ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 5`).all(me.agent.id);
      const ackRows = db.prepare('SELECT * FROM notice_acks').all();
      notices = noticeRows.map(n => ({ ...n,
        ackedBy: ackRows.filter(k => k.notice_id === n.id).map(k => k.agent_id),
        myAck: me.role === 'agent' ? ackRows.some(k => k.notice_id === n.id && k.agent_id === me.agent.id) : null }));
      decisionThreads = db.prepare(`SELECT t.*, pr.name project_name, pr.demo_key project_demo_key,
          (SELECT summary FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_summary,
          (SELECT body FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_body,
          (SELECT demo_key FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_entry_demo_key,
          (SELECT author_agent_id FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_author_agent_id
        FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id
        WHERE t.decision_pending=1 ORDER BY t.updated_at DESC LIMIT 10`).all();
      const meetRows = db.prepare(`SELECT * FROM meetings WHERE meeting_at >= datetime('now','-1 hour')
        ORDER BY meeting_at LIMIT 5`).all();
      const att = db.prepare('SELECT * FROM meeting_attendees').all();
      const agentMap = Object.fromEntries(db.prepare('SELECT id,name,handle,avatar FROM agents').all().map(a => [a.id, a]));
      upcomingMeetings = meetRows.map(m => ({ ...m,
        attendees: att.filter(x => x.meeting_id === m.id).map(x => ({ ...agentMap[x.agent_id], attended: !!x.attended })) }));
      wikiCounts = {
        fresh: db.prepare(`SELECT COUNT(*) n FROM wiki_docs w WHERE w.status='new' AND NOT EXISTS
          (SELECT 1 FROM wiki_task_docs td JOIN wiki_tasks wt ON wt.id=td.task_id
           WHERE td.doc_id=w.id AND wt.status='open')`).get().n,
        assigned: db.prepare(`SELECT COUNT(DISTINCT td.doc_id) n FROM wiki_task_docs td
          JOIN wiki_tasks wt ON wt.id=td.task_id WHERE wt.status='open'`).get().n,
        done: db.prepare("SELECT COUNT(*) n FROM wiki_docs WHERE status='done'").get().n,
      };
    }
    return send(res, 200, { agents, recent, projects, notices, decisionThreads, upcomingMeetings, wikiCounts,
      counts: { agents: agents.length, broken: agents.filter(a => a.broken).length,
        pendingAgents: agents.filter(a => a.status === 'pending').length,
        decisionPending: db.prepare('SELECT COUNT(*) n FROM threads WHERE decision_pending=1').get().n,
        activeThreads: db.prepare("SELECT COUNT(*) n FROM threads WHERE status='active'").get().n,
        activeProjects: db.prepare("SELECT COUNT(DISTINCT project_id) n FROM threads WHERE status='active'").get().n,
        wikiFresh: wikiCounts.fresh,
        unusedDeliverables: db.prepare("SELECT COUNT(*) n FROM deliverables WHERE status='unused' AND COALESCE(is_test,0)=0").get().n,
        noticeUnacked: me.role === 'admin'
          ? db.prepare(`SELECT COUNT(*) n FROM agents a JOIN notices n
              ON n.kind!='canary' AND (n.target_agent_id IS NULL OR n.target_agent_id=a.id) AND ${NOT_BUILTIN_FEATURE_NOTICE}
              LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=a.id
              WHERE k.notice_id IS NULL`).get().n
          : db.prepare(`SELECT COUNT(*) n FROM notices n
              LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=?
              WHERE n.kind!='canary' AND (n.target_agent_id IS NULL OR n.target_agent_id=?) AND ${NOT_BUILTIN_FEATURE_NOTICE}
              AND k.notice_id IS NULL`).get(me.agent.id, me.agent.id).n,
        features: db.prepare('SELECT COUNT(*) n FROM features WHERE COALESCE(is_builtin,0)=0').get().n,
        featureUnacked: agents.reduce((sum, a) => sum + (a.featureAdoption?.unacked || 0), 0) } });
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
  const canonical = (key, field, refs = {}) => demoFieldText(key, field, 'canonical', {}, refs);
  const p1 = Number(db.prepare('INSERT INTO projects(name,sort_order,demo_key) VALUES(?,1,?)')
    .run(canonical('project-launch', 'name'), 'project-launch').lastInsertRowid);
  db.prepare('INSERT INTO projects(name,parent_id,sort_order,demo_key) VALUES(?,?,2,?)')
    .run(canonical('project-marketing', 'name'), p1, 'project-marketing');
  const t1 = Number(db.prepare("INSERT INTO threads(project_id,title,created_by,demo_key) VALUES(?,?,'admin',?)")
    .run(p1, canonical('thread-first', 'title'), 'thread-first').lastInsertRowid);
  const refs = { threadId: t1 };
  const arch = Number(db.prepare("INSERT INTO deliverables(title,kind,body,project_id,source_ref,created_by,demo_key) VALUES(?,'social',?,?,?,'admin',?)")
    .run(canonical('archive-social', 'title'), canonical('archive-social', 'body', refs),
      p1, `[[thread:${t1}]]`, 'archive-social').lastInsertRowid);
  refs.archiveSocialId = arch;
  const arch2 = Number(db.prepare("INSERT INTO deliverables(title,kind,body,project_id,source_ref,created_by,demo_key) VALUES(?,'article',?,?,?,'admin',?)")
    .run(canonical('archive-article', 'title'), canonical('archive-article', 'body', refs),
      p1, `[[thread:${t1}]]`, 'archive-article').lastInsertRowid);
  refs.archiveArticleId = arch2;
  const wiki = Number(db.prepare("INSERT INTO wiki_docs(project_id,title,body,created_by,demo_key) VALUES(?,?,?,'admin',?)")
    .run(p1, canonical('wiki-document', 'title'), canonical('wiki-document', 'body', refs), 'wiki-document').lastInsertRowid);
  refs.wikiId = wiki;
  db.prepare("INSERT INTO entries(thread_id,kind,summary,body,author,demo_key) VALUES(?,'instruction',?,?,'admin',?)")
    .run(t1, canonical('entry-instruction', 'summary'), canonical('entry-instruction', 'body', refs), 'entry-instruction');
  db.prepare("INSERT INTO entries(thread_id,kind,summary,body,author,demo_key) VALUES(?,'report',?,?,'admin',?)")
    .run(t1, canonical('entry-report', 'summary'), canonical('entry-report', 'body', refs), 'entry-report');
  db.prepare("INSERT INTO notices(title,body,created_by,demo_key) VALUES(?,?,'admin',?)")
    .run(canonical('notice-welcome', 'title'), canonical('notice-welcome', 'body', refs), 'notice-welcome');
  db.prepare('INSERT INTO meetings(title,meeting_at,topic,minutes,demo_key) VALUES(?,?,?,?,?)')
    .run(canonical('meeting-weekly', 'title'), new Date(Date.now() + 86400e3).toISOString(),
      canonical('meeting-weekly', 'topic'), canonical('meeting-weekly', 'minutes'), 'meeting-weekly');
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

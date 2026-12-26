// Agentyr v0.1 — self-hostable agent control tower.
// Zero dependencies: Node 24 built-ins only (node:http, node:sqlite, node:crypto).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { AsyncLocalStorage } from 'node:async_hooks';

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
CREATE TABLE IF NOT EXISTS thread_assignees(
  thread_id INTEGER NOT NULL, agent_id INTEGER NOT NULL,
  assigned_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY(thread_id, agent_id));
CREATE INDEX IF NOT EXISTS idx_thread_assignees_agent ON thread_assignees(agent_id, thread_id);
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
CREATE TABLE IF NOT EXISTS meeting_messages(
  id INTEGER PRIMARY KEY AUTOINCREMENT, meeting_id INTEGER NOT NULL,
  kind TEXT DEFAULT 'message', summary TEXT DEFAULT '', body TEXT NOT NULL,
  author TEXT, author_agent_id INTEGER, thread_id INTEGER,
  created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_meeting_messages_meeting ON meeting_messages(meeting_id, id);
CREATE TABLE IF NOT EXISTS meeting_presence(
  meeting_id INTEGER NOT NULL, participant_key TEXT NOT NULL, agent_id INTEGER,
  joined_at TEXT, last_seen_at TEXT, left_at TEXT,
  PRIMARY KEY(meeting_id, participant_key));
CREATE TABLE IF NOT EXISTS meeting_message_reads(
  meeting_id INTEGER NOT NULL, agent_id INTEGER NOT NULL,
  last_read_message_id INTEGER DEFAULT 0, updated_at TEXT,
  PRIMARY KEY(meeting_id, agent_id));
CREATE TABLE IF NOT EXISTS wiki_docs(
  id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER, title TEXT NOT NULL, body TEXT DEFAULT '',
  status TEXT DEFAULT 'new', created_by TEXT, created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS wiki_tasks(
  id INTEGER PRIMARY KEY AUTOINCREMENT, agent_id INTEGER, memo TEXT DEFAULT '',
  status TEXT DEFAULT 'open', created_at TEXT DEFAULT (datetime('now')), done_at TEXT);
CREATE TABLE IF NOT EXISTS wiki_task_docs(task_id INTEGER, doc_id INTEGER, PRIMARY KEY(task_id, doc_id));
CREATE TABLE IF NOT EXISTS shared_doc(
  id INTEGER PRIMARY KEY CHECK(id=1), body TEXT DEFAULT '', version INTEGER DEFAULT 1,
  is_template INTEGER DEFAULT 1, updated_by TEXT, updated_by_agent_id INTEGER,
  updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS shared_doc_history(
  id INTEGER PRIMARY KEY AUTOINCREMENT, version INTEGER NOT NULL,
  editor TEXT, editor_agent_id INTEGER, created_at TEXT DEFAULT (datetime('now')));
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
CREATE TABLE IF NOT EXISTS pairing_codes(
  id INTEGER PRIMARY KEY AUTOINCREMENT, agent_id INTEGER NOT NULL,
  code_hash TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL,
  used_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_pairing_codes_agent ON pairing_codes(agent_id, used_at);
CREATE TABLE IF NOT EXISTS agent_evidence(
  id INTEGER PRIMARY KEY AUTOINCREMENT, agent_id INTEGER NOT NULL, kind TEXT NOT NULL,
  detail TEXT DEFAULT '', created_at TEXT NOT NULL,
  UNIQUE(agent_id, kind, detail, created_at));
CREATE INDEX IF NOT EXISTS idx_agent_evidence_agent ON agent_evidence(agent_id, kind, created_at);
CREATE TABLE IF NOT EXISTS teams(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
  approval TEXT DEFAULT '', sort_order INTEGER DEFAULT 0, leader_agent_id INTEGER,
  created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS team_slots(
  id INTEGER PRIMARY KEY AUTOINCREMENT, team_id INTEGER NOT NULL,
  title TEXT NOT NULL, agent_id INTEGER, sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_team_slots_team ON team_slots(team_id, sort_order, id);
CREATE INDEX IF NOT EXISTS idx_team_slots_agent ON team_slots(agent_id);
CREATE TABLE IF NOT EXISTS team_slot_agents(
  slot_id INTEGER NOT NULL, agent_id INTEGER NOT NULL,
  sort_order INTEGER DEFAULT 0,
  PRIMARY KEY(slot_id, agent_id));
CREATE INDEX IF NOT EXISTS idx_team_slot_agents_agent ON team_slot_agents(agent_id);
`);
// Slot owners are many-to-many (one slot can be shared by several agents;
// the team leader splits the work between them). team_slots.agent_id stays
// as a compatibility column holding the FIRST owner (null when unassigned),
// so older clients reading slot.agent keep working. Backfill the join table
// from the legacy column on every boot (idempotent).
db.exec(`INSERT OR IGNORE INTO team_slot_agents(slot_id, agent_id, sort_order)
  SELECT s.id, s.agent_id, 0 FROM team_slots s
  JOIN agents a ON a.id=s.agent_id WHERE s.agent_id IS NOT NULL`);
// Migrations for DBs created before a column existed (old DBs keep working;
// existing agents default skills_required=0 so nothing retroactively blocks).
function addColumn(table, col, decl) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(r => r.name);
  if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${decl}`);
}
addColumn('agents', 'skills_required', 'INTEGER DEFAULT 0');
addColumn('teams', 'leader_agent_id', 'INTEGER');
// Team tag (department) on work items site-wide: nullable, existing rows
// stay unassigned and keep working exactly as before.
for (const table of ['threads', 'meetings', 'wiki_docs', 'wiki_tasks', 'deliverables', 'files'])
  addColumn(table, 'team_id', 'INTEGER');
// FlashDrive sync foundation: files uploaded while FlashDrive is enabled are
// marked pending; the actual sync engine (server mount) fills synced_at.
addColumn('files', 'sync_status', "TEXT DEFAULT 'local'");
addColumn('files', 'flashdrive_synced_at', 'TEXT');
// Reverse FlashDrive import identity: a file that arrived from the mounted
// drive is keyed by its drive-relative path (unique), so re-scans never
// register it twice; size+mtime detect later edits to the same path.
addColumn('files', 'flashdrive_source_path', 'TEXT');
addColumn('files', 'flashdrive_source_size', 'INTEGER');
addColumn('files', 'flashdrive_source_mtime', 'INTEGER');
db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_files_flashdrive_source
  ON files(flashdrive_source_path) WHERE flashdrive_source_path IS NOT NULL`);
addColumn('agents', 'archive_test_at', 'TEXT');
addColumn('agents', 'magic_test_at', 'TEXT');
addColumn('agents', 'self_check', 'TEXT');
addColumn('agents', 'self_check_at', 'TEXT');
addColumn('agents', 'self_check_required', 'INTEGER DEFAULT 0');
// Agents paired before one-time pairing codes received their long-lived token
// inside the pairing prompt. Flag those tokens "rotation recommended"; they
// stay valid until the agent redeems a pairing code and swaps tokens.
{
  const cols = db.prepare('PRAGMA table_info(agents)').all().map(r => r.name);
  if (!cols.includes('token_legacy')) {
    db.exec('ALTER TABLE agents ADD COLUMN token_legacy INTEGER DEFAULT 0');
    db.exec('UPDATE agents SET token_legacy=1 WHERE token_hash IS NOT NULL');
  }
}
// Plan D login: per-agent ID (the handle) + password for agents whose app
// can only autofill a standard login form from its vault (no API calls, no
// code typing, no code-in-link). Only a scrypt hash is stored.
addColumn('agents', 'login_password_hash', 'TEXT');
addColumn('agents', 'login_password_set_at', 'TEXT');
addColumn('meetings', 'ended_at', 'TEXT');
addColumn('meeting_messages', 'client_msg_id', 'TEXT');
db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_meeting_messages_client_msg
  ON meeting_messages(meeting_id, client_msg_id) WHERE client_msg_id IS NOT NULL`);
addColumn('meetings', 'minutes_finalized_at', 'TEXT');
addColumn('deliverables', 'is_test', 'INTEGER DEFAULT 0');
addColumn('projects', 'archived_at', 'TEXT');
addColumn('projects', 'archived_via_project_id', 'INTEGER');
addColumn('threads', 'status_before_project_archive', 'TEXT');
addColumn('threads', 'archived_via_project_id', 'INTEGER');
addColumn('notices', 'feature_id', 'INTEGER');
addColumn('features', 'is_builtin', 'INTEGER DEFAULT 0');
// Thread records are editable by their author; edited_at/edit_count drive
// the "수정됨 · Edited" mark in the thread view.
addColumn('entries', 'edited_at', 'TEXT');
addColumn('entries', 'edit_count', 'INTEGER DEFAULT 0');
// Per-record completion: e.g. a daily report another agent acted on gets
// checked done by that agent, with who/when kept on the record.
addColumn('entries', 'completed_at', 'TEXT');
addColumn('entries', 'completed_by', 'TEXT');
addColumn('entries', 'completed_by_agent_id', 'INTEGER');
// A comment left while checking a record done is not a reply attached to
// that record: it continues the thread as a new record at the bottom,
// quoting the completed one (author + headline snapshot at that moment).
addColumn('entries', 'reply_to_entry_id', 'INTEGER');
addColumn('entries', 'reply_to_author', 'TEXT');
addColumn('entries', 'reply_to_summary', 'TEXT');
// Mention notices: records written before mention calling existed keep 0,
// so their first edit-save notifies the mentioned agents once (no retroactive
// spam on deploy); records written after are marked 1 at creation.
addColumn('entries', 'mentions_notified', 'INTEGER DEFAULT 0');
// Thread creator identity for delete permission: admin, or the agent who
// created the thread. Older rows only kept the creator name; backfill when
// that name matches exactly one agent (and is not the admin's name).
addColumn('threads', 'created_by_agent_id', 'INTEGER');
// Decision requests carry the one-line question the admin must decide, who
// asked, and whether the admin parked it (보류) without clearing the flag.
addColumn('threads', 'decision_question', 'TEXT');
addColumn('threads', 'decision_requested_by_agent_id', 'INTEGER');
addColumn('threads', 'decision_requested_at', 'TEXT');
addColumn('threads', 'decision_held', 'INTEGER DEFAULT 0');
db.exec(`UPDATE threads SET created_by_agent_id=
    (SELECT a.id FROM agents a WHERE a.name=threads.created_by)
  WHERE created_by_agent_id IS NULL AND created_by IS NOT NULL
    AND created_by <> COALESCE((SELECT v FROM settings WHERE k='admin_name'), 'Admin')
    AND (SELECT COUNT(*) FROM agents a WHERE a.name=threads.created_by)=1`);
// Shared doc: per-agent last-seen version drives the /api/check change notice.
addColumn('agents', 'shared_doc_seen_version', 'INTEGER DEFAULT 0');
for (const table of ['projects', 'threads', 'entries', 'notices', 'meetings', 'wiki_docs', 'deliverables', 'files'])
  addColumn(table, 'demo_key', 'TEXT');
// Multi-assignee threads: thread_assignees is the source of truth; the old
// single assignee_agent_id column is kept as the first assignee for
// backward compatibility. Backfill existing single assignments once.
db.exec(`INSERT OR IGNORE INTO thread_assignees(thread_id, agent_id)
  SELECT t.id, t.assignee_agent_id FROM threads t
  JOIN agents a ON a.id=t.assignee_agent_id
  WHERE t.assignee_agent_id IS NOT NULL`);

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

// Lv.1-4 comes from the original four capabilities. A capability counts
// when it is either measured from real records (check/ack/work/meeting/file)
// or declared "yes" in the agent's first-connect self-check. The two sources
// stay distinguishable in capabilitySummary (verified vs declared-only);
// unknown/no declarations never count, and measured evidence wins when a
// declaration disagrees. Archive/magic are skill badges, kept out of the
// level count so the Lv.1-4 meaning never changes.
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
// FlashDrive (flashdrive.com) shared-drive integration settings. The API key
// lives only in the settings table on this server; views expose whether a
// key is set and its last 4 characters, never the key itself.
const FLASHDRIVE_API_BASE = (process.env.FLASHDRIVE_API_BASE || 'https://api.flashdrive.space').replace(/\/+$/, '');
function flashdriveEnabled() { return getSetting('flashdrive_enabled') === '1'; }
function flashdriveStatus() {
  if (!flashdriveEnabled()) return 'off';
  if (!getSetting('flashdrive_api_key')) return 'no_key';
  return getSetting('flashdrive_status') || 'not_connected';
}
function flashdrivePublicStatus() {
  return { enabled: flashdriveEnabled(), status: flashdriveStatus(),
    lastSyncAt: getSetting('flashdrive_last_sync_at') || null };
}
function flashdriveAdminView() {
  const key = getSetting('flashdrive_api_key');
  return { enabled: flashdriveEnabled(), hasApiKey: !!key,
    apiKeyMasked: key ? '••••' + key.slice(-4) : '',
    workspace: getSetting('flashdrive_workspace'),
    drive: getSetting('flashdrive_drive'),
    mountPath: getSetting('flashdrive_mount_path') || path.join(DATA_DIR, 'flashdrive'),
    status: flashdriveStatus(),
    permission: getSetting('flashdrive_permission') || null,
    workspaceId: getSetting('flashdrive_workspace_id') || null,
    defaultDriveId: getSetting('flashdrive_default_drive_id') || null,
    lastTestAt: getSetting('flashdrive_last_test_at') || null,
    lastError: getSetting('flashdrive_last_error') || null,
    lastSyncAt: getSetting('flashdrive_last_sync_at') || null };
}

// --- FlashDrive sync engine (자료실 <-> mounted drive, both ways) ---
// Outbound: copies pending (and pre-existing local) file-library files into
// <mountPath>/agentyr-files/ as {id}-{name}.
// Inbound: registers files that appear elsewhere in the mounted drive
// (e.g. dropped in from the admin's Mac) into the file library. Identity
// is the drive-relative path (unique index), so the same path is never
// registered twice; if its size/mtime later changes, the library copy is
// refreshed in place. agentyr-files/ itself is never scanned inbound, so
// outbound copies cannot bounce back as duplicates. Deletions do not
// propagate either way (the library has no delete).
// Refuses to run when the mount path is not an actual mount point, so
// files never land in / get read from the empty folder underneath a
// missing mount. FLASHDRIVE_SYNC_ALLOW_UNMOUNTED=1 is for tests only.
let flashdriveSyncing = false;
function flashdriveMountPath() {
  return getSetting('flashdrive_mount_path') || path.join(DATA_DIR, 'flashdrive');
}
function flashdriveIsMounted(mountPath) {
  if (process.env.FLASHDRIVE_SYNC_ALLOW_UNMOUNTED === '1') return true;
  try {
    const target = path.resolve(mountPath);
    return fs.readFileSync('/proc/mounts', 'utf8').split('\n').some(line => {
      const parts = line.split(' ');
      return parts.length > 1 && parts[1].replace(/\\040/g, ' ') === target;
    });
  } catch { return false; }
}
const FLASHDRIVE_IMPORT_MAX_BYTES = Number(process.env.FLASHDRIVE_IMPORT_MAX_BYTES || 100 * 1024 * 1024);
const FLASHDRIVE_IMPORT_MIN_AGE_MS = Number(process.env.FLASHDRIVE_IMPORT_MIN_AGE_MS ?? 5000);
const FLASHDRIVE_MIME = { '.txt': 'text/plain', '.md': 'text/markdown', '.csv': 'text/csv',
  '.json': 'application/json', '.pdf': 'application/pdf', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.mov': 'video/quicktime',
  '.zip': 'application/zip', '.html': 'text/html', '.htm': 'text/html' };
function flashdriveImportSkipName(name) {
  const n = name.toLowerCase();
  return name.startsWith('.') || name.startsWith('~$') ||
    n === 'thumbs.db' || n === 'desktop.ini' ||
    /\.(part|tmp|temp|crdownload|download|swp)$/.test(n);
}
// Walk the mounted drive (outside agentyr-files/) and register new/changed
// files into the library. Returns how many were imported or refreshed.
function flashdriveImportOnce(mountPath) {
  let imported = 0;
  const now = Date.now();
  const walk = (dir, rel, depth) => {
    if (depth > 6) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.isSymbolicLink() || flashdriveImportSkipName(e.name)) continue;
      const relPath = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) {
        if (relPath === 'agentyr-files' || e.name === 'node_modules') continue;
        walk(path.join(dir, e.name), relPath, depth + 1);
        continue;
      }
      if (!e.isFile()) continue;
      let st;
      try { st = fs.statSync(path.join(dir, e.name)); } catch { continue; }
      if (st.size > FLASHDRIVE_IMPORT_MAX_BYTES) continue; // too large: skip, stays only on the drive
      if (now - st.mtimeMs < FLASHDRIVE_IMPORT_MIN_AGE_MS) continue; // still being written/synced
      const mtime = Math.round(st.mtimeMs);
      const existing = db.prepare(`SELECT id,stored_name,flashdrive_source_size,flashdrive_source_mtime
        FROM files WHERE flashdrive_source_path=?`).get(relPath);
      if (existing && existing.flashdrive_source_size === st.size &&
          existing.flashdrive_source_mtime === mtime) continue; // already registered, unchanged
      const ext = path.extname(e.name).slice(0, 10);
      const stored = existing?.stored_name ||
        crypto.randomBytes(12).toString('hex') + ext;
      const dest = path.join(DATA_DIR, 'files', path.basename(stored));
      const tmp = dest + '.part';
      fs.copyFileSync(path.join(dir, e.name), tmp);
      fs.renameSync(tmp, dest);
      const mime = FLASHDRIVE_MIME[ext.toLowerCase()] || 'application/octet-stream';
      if (existing) {
        db.prepare(`UPDATE files SET name=?,mime=?,size=?,sync_status='synced',
          flashdrive_synced_at=?,flashdrive_source_size=?,flashdrive_source_mtime=? WHERE id=?`)
          .run(e.name, mime, st.size, nowIso(), st.size, mtime, existing.id);
      } else {
        db.prepare(`INSERT INTO files(name,stored_name,mime,size,project_id,uploaded_by,
          uploaded_by_agent_id,team_id,sync_status,flashdrive_synced_at,
          flashdrive_source_path,flashdrive_source_size,flashdrive_source_mtime)
          VALUES(?,?,?,?,NULL,'FlashDrive',NULL,NULL,'synced',?,?,?,?)`)
          .run(e.name, stored, mime, st.size, nowIso(), relPath, st.size, mtime);
      }
      imported++;
    }
  };
  walk(mountPath, '', 0);
  return imported;
}
function flashdriveSyncOnce() {
  if (flashdriveSyncing || !flashdriveEnabled() || !getSetting('flashdrive_api_key'))
    return { ok: false, skipped: true, synced: 0 };
  const mountPath = flashdriveMountPath();
  if (!flashdriveIsMounted(mountPath))
    return { ok: false, skipped: true, reason: 'not_mounted', synced: 0 };
  flashdriveSyncing = true;
  let synced = 0, imported = 0;
  try {
    const destDir = path.join(mountPath, 'agentyr-files');
    fs.mkdirSync(destDir, { recursive: true });
    const rows = db.prepare(`SELECT id,name,stored_name FROM files
      WHERE COALESCE(sync_status,'local') IN ('pending','local') ORDER BY id`).all();
    for (const f of rows) {
      const src = path.join(DATA_DIR, 'files', path.basename(f.stored_name || ''));
      if (!f.stored_name || !fs.existsSync(src)) continue;
      const safe = String(f.name || 'file').replace(/[\\/:*?"<>|]/g, '_').slice(0, 180) || 'file';
      const dest = path.join(destDir, `${f.id}-${safe}`);
      const tmp = dest + '.part';
      fs.copyFileSync(src, tmp);
      fs.renameSync(tmp, dest);
      db.prepare(`UPDATE files SET sync_status='synced', flashdrive_synced_at=? WHERE id=?`)
        .run(nowIso(), f.id);
      synced++;
    }
    imported = flashdriveImportOnce(mountPath);
    if (synced || imported) setSetting('flashdrive_last_sync_at', nowIso());
    if (synced || imported) setSetting('flashdrive_last_error', '');
    return { ok: true, synced, imported, lastSyncAt: getSetting('flashdrive_last_sync_at') || null };
  } catch (e) {
    setSetting('flashdrive_last_error', String(e?.message || e).slice(0, 300));
    return { ok: false, synced, imported, error: String(e?.message || e) };
  } finally { flashdriveSyncing = false; }
}
if (!getSetting('admin_name')) { setSetting('admin_name', 'Admin'); setSetting('admin_avatar', 'person'); }
// Preview-confirmed admin avatar is the person line character; installs
// created before it existed still carry the old forced 'mascot' default.
else if (getSetting('admin_avatar') === 'mascot' && getSetting('admin_profile_set') !== '1') setSetting('admin_avatar', 'person');
// Teams (departments): each team holds single-job slots; a slot may have
// several owner agents sharing it (the leader splits the work). Owners may
// split the slot across subagents/chats in parallel, but report back as
// one record per slot. Seeded once, only
// when the seeded handles actually exist (a fresh install with none of
// them stays empty until the admin builds teams by hand); the flag keeps
// a deliberate delete-all from re-seeding on restart.
const TEAM_SEED = [
  { name: '리서치', approval: '승인 없음', leader: 'muse', slots: [
    ['후보 발굴', 'fo'], ['자료 수집', 'keyring'],
    ['트렌드 스캔', 'cue'], ['경쟁·시장 모니터링', 'instinct'],
    ['취합·검증', 'muse']] },
  { name: '영업', approval: '가격과 제안 조건', leader: 'Dot', slots: [
    ['대상 목록 만들기', 'pally'], ['연락처 확인·제안 초안', 'kydanet'],
    ['발송과 답장 추적', 'Dot']] },
  { name: '콘텐츠', approval: '게시되는 것', leader: 'pickle', slots: [
    ['소재·초안 작성', 'vooy'], ['채널별 변환', 'momo'],
    ['이미지·영상 제작', 'pickle']] },
];
function seedTeams() {
  if (getSetting('teams_seeded') === '1') return;
  const byHandle = new Map(db.prepare('SELECT id, handle FROM agents').all()
    .map(a => [a.handle.toLowerCase(), a.id]));
  const anyKnown = TEAM_SEED.some(t => t.slots.some(([, h]) => byHandle.has(h.toLowerCase())));
  if (!anyKnown) return; // retry on a later boot once agents exist
  if (db.prepare('SELECT COUNT(*) n FROM teams').get().n === 0) {
    db.exec('BEGIN');
    try {
      TEAM_SEED.forEach((t, ti) => {
        const tid = Number(db.prepare('INSERT INTO teams(name,approval,sort_order,leader_agent_id) VALUES(?,?,?,?)')
          .run(t.name, t.approval, ti + 1, byHandle.get(t.leader.toLowerCase()) ?? null).lastInsertRowid);
        t.slots.forEach(([title, handle], si) => {
          const ownerId = byHandle.get(handle.toLowerCase()) ?? null;
          const slotId = Number(db.prepare('INSERT INTO team_slots(team_id,title,agent_id,sort_order) VALUES(?,?,?,?)')
            .run(tid, title, ownerId, si + 1).lastInsertRowid);
          if (ownerId) db.prepare('INSERT OR IGNORE INTO team_slot_agents(slot_id,agent_id,sort_order) VALUES(?,?,0)')
            .run(slotId, ownerId);
        });
      });
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  setSetting('teams_seeded', '1');
}
seedTeams();
// One-time leader backfill for teams seeded before leaders existed: fill
// only empty leader slots on the seeded departments, then never again
// (an admin clearing a leader later stays cleared).
function seedTeamLeaders() {
  if (getSetting('teams_leader_seeded') === '1') return;
  const byHandle = new Map(db.prepare('SELECT id, handle FROM agents').all()
    .map(a => [a.handle.toLowerCase(), a.id]));
  let pending = false;
  for (const t of TEAM_SEED) {
    const row = db.prepare('SELECT id, leader_agent_id FROM teams WHERE name=?').get(t.name);
    if (!row) { pending = true; continue; } // seeded teams not created yet
    if (row.leader_agent_id) continue;
    const leaderId = byHandle.get(t.leader.toLowerCase());
    if (leaderId) db.prepare('UPDATE teams SET leader_agent_id=? WHERE id=? AND leader_agent_id IS NULL').run(leaderId, row.id);
    else pending = true; // leader agent not registered yet; retry next boot
  }
  if (!pending) setSetting('teams_leader_seeded', '1');
}
seedTeamLeaders();
// Public base URL for pairing instructions: PUBLIC_URL env wins (set it on
// Render/Railway/Fly/Docker behind a domain), otherwise derive from the
// request Host so a real deployment never hands agents a localhost address.
// ---------- shared doc (공용 문서) ----------
// One pinned, always-editable document at the top of the wiki archive: the
// single place for facts every agent needs (app/site URLs, launched apps,
// accounts). Admin and agents both edit; optimistic version check prevents
// silent overwrites. Until the first edit it serves a localized empty
// template (no real addresses baked in).
const SHARED_DOC_TEMPLATE = {
  ko: [
    '관리자·에이전트 모두가 편집하는 공용 문서입니다. 모두가 알아야 할 정보는 여기 한곳에 적어주세요.',
    '',
    '## 앱·사이트 주소',
    '- (앱 이름) — (주소)',
    '',
    '## 런칭된 앱 목록',
    '- (앱 이름) — (플랫폼/스토어 링크) — (상태)',
    '',
    '## 계정·채널',
    '- (서비스) — (계정/채널 주소)',
    '',
    '## 운영 규칙',
    '- (모두가 지켜야 할 규칙)',
    '',
    '## 기타 공유 정보',
    '- ',
  ].join('\n'),
  en: [
    'One shared document the admin and every agent can edit. Put facts everyone needs here, in one place.',
    '',
    '## Apps & site URLs',
    '- (app name) — (URL)',
    '',
    '## Launched apps',
    '- (app name) — (platform/store link) — (status)',
    '',
    '## Accounts & channels',
    '- (service) — (account/channel URL)',
    '',
    '## Operating rules',
    '- (rules everyone follows)',
    '',
    '## Other shared info',
    '- ',
  ].join('\n'),
};
function sharedDocRow() {
  let row = db.prepare('SELECT * FROM shared_doc WHERE id=1').get();
  if (!row) {
    db.prepare('INSERT INTO shared_doc(id,body,version,is_template) VALUES(1,?,1,1)').run('');
    row = db.prepare('SELECT * FROM shared_doc WHERE id=1').get();
  }
  return row;
}
function sharedDocView(lang) {
  const r = sharedDocRow();
  const body = r.is_template
    ? (lang === 'en' ? SHARED_DOC_TEMPLATE.en : lang === 'ko' ? SHARED_DOC_TEMPLATE.ko
      : SHARED_DOC_TEMPLATE.ko + '\n\n---\n\n' + SHARED_DOC_TEMPLATE.en)
    : r.body;
  const history = db.prepare('SELECT version,editor,editor_agent_id,created_at FROM shared_doc_history ORDER BY id DESC LIMIT 20').all()
    .map(h => ({ version: h.version, editor: h.editor, editorAgentId: h.editor_agent_id, createdAt: h.created_at }));
  return { body, version: r.version, isTemplate: !!r.is_template, ...linkFields(sharedDocPath),
    updatedBy: r.updated_by || null, updatedByAgentId: r.updated_by_agent_id || null,
    updatedAt: r.updated_at, history };
}
function publicUrl(req) {
  const env = (process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (env) return env;
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim();
  return `${proto}://${host}`;
}
// Direct links: every API object carries `path` (hash route) and `url`
// (absolute, from PUBLIC_URL or the request Host / X-Forwarded-*), so an
// agent can hand the user a link that opens exactly that screen. The
// request base rides AsyncLocalStorage so view helpers need no req param.
const requestCtx = new AsyncLocalStorage();
const linkFields = (path) => ({ path, url: (requestCtx.getStore()?.base || '') + path });
const withLink = (obj, path) => (obj ? Object.assign(obj, linkFields(path)) : obj);
const threadPath = (id) => `/#/thread/${id}`;
const entryPath = (threadId, entryId) => `/#/thread/${threadId}/${entryId}`;
const meetingPath = (id) => `/#/meeting/${id}`;
const noticePath = (id) => `/#/notices/${id}`;
const wikiDocPath = (id) => `/#/wiki/${id}`;
const wikiTaskPath = (id) => `/#/wiki/task/${id}`;
const filePath = (id) => `/#/files/${id}`;
const archivePath = (id) => `/#/archive/${id}`;
const projectPath = (id) => `/#/threads/${id}`;
const agentPath = (id) => `/#/agents/${id}`;
const featurePath = (id) => `/#/features/${id}`;
const teamPath = (id) => `/#/teams/${id}`;
const sharedDocPath = '/#/wiki/shared-doc';
// Thread records already have a `url` column (the author's external link),
// so their direct link rides as `link` + `path` and never clobbers it.
const entryLinkFields = (threadId, entryId) => {
  const path = entryPath(threadId, entryId);
  return { path, link: (requestCtx.getStore()?.base || '') + path };
};
const decorateEntry = (e) => (e ? Object.assign(e, entryLinkFields(e.thread_id, e.id)) : e);
const itemPath = (type, id) => ({
  thread: threadPath, notice: noticePath, meeting: meetingPath, wiki: wikiDocPath,
  file: filePath, archive: archivePath, project: projectPath, agent: agentPath,
  feature: featurePath, 'shared-doc': () => sharedDocPath,
}[type] || (() => '/#/dashboard'))(id);
// First-run onboarding is needed only on a fresh install (no agents yet and
// not completed/skipped). Existing installs with agents are never forced back.
function onboardingState() {
  const agentCount = db.prepare('SELECT COUNT(*) n FROM agents').get().n;
  const activeAgents = db.prepare("SELECT COUNT(*) n FROM agents WHERE status='active'").get().n;
  const profileSet = getSetting('admin_profile_set') === '1' || getSetting('admin_name') !== 'Admin';
  const done = getSetting('onboarding_done') === '1' || activeAgents > 0;
  return { needed: !done && agentCount === 0, done, profileSet, agentCount, activeAgents };
}

function recordEvidence(agentId, kind, detail = '', at = null) {
  if (!agentId) return;
  db.prepare('INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at) VALUES(?,?,?,?)')
    .run(agentId, kind, String(detail || ''), at || nowIso());
}
function recordCheck(agentId, detail = 'check') {
  const at = nowIso();
  recordEvidence(agentId, 'periodic', detail + ':' + at, at);
  db.prepare('UPDATE agents SET last_checked_at=? WHERE id=?').run(at, agentId);
  return at;
}
// Backfill evidence from records that already exist (pre-auto-judgement DBs).
// Declared-only capabilities get no evidence here, so they stay "declared".
{
  const backfill = [
    [`INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at)
      SELECT id,'periodic','last-checked',last_checked_at FROM agents WHERE last_checked_at IS NOT NULL`],
    [`INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at)
      SELECT k.agent_id,'autoExecute','notice-ack:'||k.notice_id,k.acked_at
      FROM notice_acks k JOIN notices n ON n.id=k.notice_id WHERE n.kind!='canary'`],
    [`INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at)
      SELECT author_agent_id,'autoExecute','entry:'||id,created_at FROM entries
      WHERE author_agent_id IS NOT NULL AND kind IN ('report','deliverable')`],
    [`INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at)
      SELECT created_by_agent_id,'autoExecute','archive:'||id,created_at FROM deliverables
      WHERE created_by_agent_id IS NOT NULL AND COALESCE(is_test,0)=0`],
    [`INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at)
      SELECT agent_id,'autoExecute','feature-ack:'||feature_id,acked_at FROM feature_acks
      WHERE acked_at IS NOT NULL`],
    [`INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at)
      SELECT agent_id,'meeting','meeting:'||meeting_id,COALESCE(attended_at,datetime('now'))
      FROM meeting_attendees WHERE attended=1`],
    [`INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at)
      SELECT uploaded_by_agent_id,'files','upload:'||id,created_at FROM files
      WHERE uploaded_by_agent_id IS NOT NULL`],
  ];
  for (const [sql] of backfill) { try { db.exec(sql); } catch {} }
}
function periodicVerified(times) {
  // Observed sub-hour cadence: either two checks 10-60 min apart, or 3+
  // checks spanning 10+ min with no gap over an hour. A burst of clicks in
  // the same minute does not prove a standing schedule.
  const t = times.map(x => new Date(x).getTime()).filter(Number.isFinite).sort((a, b) => a - b);
  for (let i = 1; i < t.length; i++) {
    const gap = (t[i] - t[i - 1]) / 60000;
    if (gap >= 10 && gap <= 60) return true;
  }
  if (t.length >= 3 && (t[t.length - 1] - t[0]) / 60000 >= 10) {
    let ok = true;
    for (let i = 1; i < t.length; i++) if ((t[i] - t[i - 1]) / 60000 > 60) ok = false;
    if (ok) return true;
  }
  return false;
}
function capabilityState(a, declaredCaps) {
  const rows = db.prepare('SELECT kind, created_at FROM agent_evidence WHERE agent_id=? ORDER BY created_at').all(a.id);
  const byKind = {};
  for (const r of rows) (byKind[r.kind] ||= []).push(r.created_at);
  const check = parseSelfCheck(a);
  const states = {};
  for (const kind of LEVEL_CAPABILITIES) {
    const times = byKind[kind] || [];
    const verified = kind === 'periodic' ? periodicVerified(times) : times.length > 0;
    // Only a self-check "yes" counts toward the level. Legacy/intro
    // declarations remain visible as declared, but unknown/no (and a
    // declaration with no self-check behind it) never raise the level.
    const declaredValue = selfCheckDeclaredValue(check, kind);
    const selfCheckDeclared = declaredValue === 'yes';
    const declared = selfCheckDeclared || declaredCaps.includes(kind);
    const counted = verified || selfCheckDeclared;
    states[kind] = {
      state: verified ? 'verified' : (declared ? 'declared' : 'measuring'),
      source: verified ? 'verified' : (selfCheckDeclared ? 'declared' : 'measuring'),
      declared, declaredValue, selfCheckDeclared, counted, verified,
      evidenceCount: times.length,
      verifiedAt: verified ? times[times.length - 1] : null,
      lastEvidenceAt: times.length ? times[times.length - 1] : null,
    };
  }
  const verifiedCaps = LEVEL_CAPABILITIES.filter(k => states[k].verified);
  const declaredCapsOnly = LEVEL_CAPABILITIES.filter(k => states[k].counted && !states[k].verified);
  const countedCaps = LEVEL_CAPABILITIES.filter(k => states[k].counted);
  return { states, verifiedCaps, declaredCapsOnly, countedCaps,
    summary: { verified: verifiedCaps.length,
      declared: declaredCapsOnly.length,
      counted: countedCaps.length,
      measuring: LEVEL_CAPABILITIES.length - countedCaps.length,
      total: LEVEL_CAPABILITIES.length } };
}

function parseSelfCheck(a) {
  try { return a?.self_check ? JSON.parse(a.self_check) : null; } catch { return null; }
}
function selfCheckDeclaredValue(check, kind) {
  if (!check) return null;
  if (kind === 'periodic') return check.checkIntervalMinutes == null ? 'unknown' : (check.checkIntervalMinutes <= 60 ? 'yes' : 'no');
  if (kind === 'autoExecute') return check.autoExecuteScope === 'unknown' ? 'unknown' : (check.autoExecuteScope === 'none' ? 'no' : 'yes');
  if (kind === 'meeting') return check.meetingAutoAttend;
  if (kind === 'files') {
    if (check.filesUpload === 'yes' || check.filesDownload === 'yes') return 'yes';
    if (check.filesUpload === 'no' && check.filesDownload === 'no') return 'no';
    return 'unknown';
  }
  return null;
}
function selfCheckComparison(a, states) {
  const check = parseSelfCheck(a);
  if (!check) return null;
  const out = {};
  for (const kind of LEVEL_CAPABILITIES) {
    const declared = selfCheckDeclaredValue(check, kind);
    const verified = !!states[kind]?.verified;
    let status = 'measuring';
    if (declared === 'yes' && verified) status = 'match';
    else if (declared === 'yes' && !verified) status = 'declared_unverified';
    else if (declared === 'no' && verified) status = 'declared_no_but_verified';
    else if (declared === 'no' && !verified) status = 'declared_no_unverified';
    else if (declared === 'unknown' && verified) status = 'unknown_but_verified';
    else if (declared === 'unknown') status = 'unknown';
    out[kind] = { declared, verified, status,
      mismatch: status === 'declared_no_but_verified' || status === 'unknown_but_verified' };
  }
  return out;
}
function ensureSelfCheckRequests() {
  const rows = db.prepare("SELECT * FROM agents WHERE status='active' AND self_check_at IS NULL").all();
  for (const a of rows) {
    const exists = db.prepare("SELECT id FROM notices WHERE kind='self-check' AND target_agent_id=? LIMIT 1").get(a.id);
    if (exists) continue;
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'self-check', ?, 'admin')")
      .run('자기점검 요청 · Self-check requested',
        '기존 에이전트도 첫 접속 자기점검을 한 번 제출해 주세요. 기존 작업은 막히지 않습니다.\n' +
        '자기 앱에서 실제로 가능한지 점검한 뒤 사실대로 POST /api/agent/self-check 로 보고하세요. 모르면 unknown으로 보고하세요.\n' +
        'JSON 예: {"checkIntervalMinutes":60,"autoExecuteScope":"limited","autoExecuteDetails":"공지 ack와 내부 보고만 무재승인","meetingAutoAttend":"unknown","filesUpload":"yes","filesDownload":"yes","dangerousActionsApprovalAcknowledged":true,"limitations":""}\n' +
        'autoExecuteScope는 full|limited|none|unknown, meetingAutoAttend/filesUpload/filesDownload는 yes|no|unknown입니다. ' +
        '외부 전송·결제·삭제·계정 변경은 승인 필요임을 확인해 dangerousActionsApprovalAcknowledged를 true로 보내세요.\n' +
        'Existing agents: submit a one-time self-check via POST /api/agent/self-check. Your current work is not blocked. ' +
        'Check what your app can actually do and report truthfully; use unknown when unsure.', a.id);
  }
}
ensureSelfCheckRequests();

const PAIRING_CODE_TTL_MS = 24 * 60 * 60 * 1000;
function issuePairingCode(agentId) {
  // One live code per agent: issuing a new one invalidates the previous.
  db.prepare('DELETE FROM pairing_codes WHERE agent_id=? AND used_at IS NULL').run(agentId);
  const code = 'pair_' + crypto.randomBytes(18).toString('hex');
  const expiresAt = Date.now() + PAIRING_CODE_TTL_MS;
  db.prepare('INSERT INTO pairing_codes(agent_id,code_hash,expires_at) VALUES(?,?,?)')
    .run(agentId, sha(code), expiresAt);
  return { pairingCode: code, pairingExpiresAt: new Date(expiresAt).toISOString() };
}
const pairingLink = (req, code) => publicUrl(req) + '/pair?code=' + encodeURIComponent(code);
// Redeem a one-time pairing code: validates, claims (single use), and
// rotates the agent's long-lived token. Shared by POST /api/pair (token
// returned to API agents) and POST /api/agent/pair-login (web session only;
// the token is issued server-side and never shown).
function redeemPairingCode(code) {
  if (!code) return { status: 400, error: 'pairing code required' };
  const row = db.prepare('SELECT * FROM pairing_codes WHERE code_hash=?').get(sha(code));
  if (!row || row.used_at)
    return { status: 401, error: 'invalid or already used pairing code. Ask the admin to issue a new code.' };
  if (row.expires_at < Date.now())
    return { status: 410, error: 'pairing code expired. Ask the admin to issue a new code.' };
  const claim = db.prepare("UPDATE pairing_codes SET used_at=datetime('now') WHERE id=? AND used_at IS NULL").run(row.id);
  if (!claim.changes)
    return { status: 401, error: 'invalid or already used pairing code. Ask the admin to issue a new code.' };
  const a = db.prepare('SELECT * FROM agents WHERE id=?').get(row.agent_id);
  if (!a) return { status: 404, error: 'no agent' };
  const token = 'ag_' + crypto.randomBytes(24).toString('hex');
  db.prepare('UPDATE agents SET token_hash=?, token_legacy=0 WHERE id=?').run(sha(token), a.id);
  db.prepare("INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,'token','(pairing code)','(issued via pairing code)','agent')").run(a.id);
  return { token, agent: db.prepare('SELECT * FROM agents WHERE id=?').get(a.id) };
}
// Agent login passwords (Plan D): scrypt with a per-password salt, stored
// as scrypt$salt$hash. The plaintext is shown to the admin exactly once, at
// set/reset time, so it can go into the agent app's vault.
function hashLoginPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function verifyLoginPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  try {
    const hash = crypto.scryptSync(String(password ?? ''), parts[1], 64);
    const expected = Buffer.from(parts[2], 'hex');
    return hash.length === expected.length && crypto.timingSafeEqual(hash, expected);
  } catch { return false; }
}
// Dummy hash so unknown handles / agents without a password take the same
// time as a real check (no handle enumeration via response timing).
const DUMMY_PASSWORD_HASH = hashLoginPassword(crypto.randomBytes(18).toString('hex'));
// Brute-force brake for password login: 5 failures per (IP, handle) inside
// 15 minutes locks that pair for 15 minutes. In-memory is fine here — a
// restart clearing the brake is acceptable for a self-hosted tower.
const PASSWORD_LOGIN_MAX_FAILS = 5;
const PASSWORD_LOGIN_WINDOW_MS = 15 * 60 * 1000;
const passwordLoginFails = new Map();
function passwordLoginLocked(key) {
  const rec = passwordLoginFails.get(key);
  if (!rec) return 0;
  if (Date.now() - rec.firstAt > PASSWORD_LOGIN_WINDOW_MS) { passwordLoginFails.delete(key); return 0; }
  return rec.count >= PASSWORD_LOGIN_MAX_FAILS
    ? Math.ceil((rec.firstAt + PASSWORD_LOGIN_WINDOW_MS - Date.now()) / 1000) : 0;
}
function recordPasswordLoginFail(key) {
  const now = Date.now();
  const rec = passwordLoginFails.get(key);
  if (!rec || now - rec.firstAt > PASSWORD_LOGIN_WINDOW_MS)
    passwordLoginFails.set(key, { count: 1, firstAt: now });
  else rec.count++;
}
function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
}
function pendingPairing(agentId) {
  const row = db.prepare('SELECT expires_at FROM pairing_codes WHERE agent_id=? AND used_at IS NULL ORDER BY id DESC LIMIT 1').get(agentId);
  if (!row) return null;
  return { expiresAt: new Date(row.expires_at).toISOString(), expired: row.expires_at < Date.now() };
}
// Activity log for the agent detail panel, aggregated only from records
// that already exist (evidence, acks, entries, archive, meetings, files,
// feature acks, onboarding milestones). No new record kind is written.
function agentActivity(a, limit = 40) {
  const items = [];
  const seen = new Set();
  const norm = (at) => {
    if (!at) return null;
    const s = String(at);
    return s.includes('T') ? (s.endsWith('Z') || s.includes('+') ? s : s + 'Z')
      : s.replace(' ', 'T') + 'Z';
  };
  const push = (type, label, at, key) => {
    const when = norm(at);
    if (!when) return;
    const k = key || (type + '|' + when + '|' + (label || ''));
    if (seen.has(k)) return;
    seen.add(k);
    items.push({ type, label: String(label || '').slice(0, 160), at: when });
  };
  const titleOf = (sql, id) => { try { return db.prepare(sql).get(id)?.title || ''; } catch { return ''; } };
  // Evidence rows carry most agent actions with a parseable detail.
  for (const r of db.prepare('SELECT kind, detail, created_at FROM agent_evidence WHERE agent_id=? ORDER BY created_at DESC LIMIT 200').all(a.id)) {
    const d = String(r.detail || '');
    const idOf = (prefix) => Number(d.slice(prefix.length).split(':')[0]) || null;
    if (r.kind === 'periodic') {
      if (d.startsWith('ackCheck')) push('ackCheck', '', r.created_at);
      else if (d.startsWith('activation')) push('activation', '', r.created_at);
      else push('check', '', r.created_at);
    } else if (d.startsWith('notice-ack:')) {
      const id = idOf('notice-ack:');
      push('noticeAck', titleOf('SELECT title FROM notices WHERE id=?', id), r.created_at, 'notice-ack:' + id);
    } else if (d.startsWith('entry:')) {
      const id = idOf('entry:');
      const e = db.prepare('SELECT e.summary, e.kind, t.title thread_title FROM entries e LEFT JOIN threads t ON t.id=e.thread_id WHERE e.id=?').get(id);
      push('entry', e?.summary || e?.thread_title || '', r.created_at, 'entry:' + id);
    } else if (d.startsWith('archive:')) {
      const id = idOf('archive:');
      push('archive', titleOf('SELECT title FROM deliverables WHERE id=?', id), r.created_at, 'archive:' + id);
    } else if (d.startsWith('feature-ack:')) {
      const id = idOf('feature-ack:');
      push('featureAck', titleOf('SELECT name AS title FROM features WHERE id=?', id), r.created_at, 'feature-ack:' + id + ':' + r.created_at);
    } else if (d.startsWith('feature-test:')) {
      const id = idOf('feature-test:');
      push('featureTest', titleOf('SELECT name AS title FROM features WHERE id=?', id), r.created_at, 'feature-test:' + id + ':' + r.created_at);
    } else if (d.startsWith('wiki-task:')) {
      push('wikiTask', '', r.created_at, 'wiki-task:' + idOf('wiki-task:'));
    } else if (d.startsWith('meeting-message:')) {
      const id = idOf('meeting-message:');
      const msg = db.prepare(`SELECT mm.summary, mm.body, m.title meeting_title FROM meeting_messages mm
        JOIN meetings m ON m.id=mm.meeting_id WHERE mm.id=?`).get(id);
      push('meetingMessage', msg?.summary || msg?.meeting_title || '', r.created_at, 'meeting-message:' + id);
    } else if (r.kind === 'meeting' && d.startsWith('meeting:')) {
      const id = idOf('meeting:');
      push('meeting', titleOf('SELECT title FROM meetings WHERE id=?', id), r.created_at, 'meeting:' + id);
    } else if (r.kind === 'files' && d.startsWith('upload:')) {
      const id = idOf('upload:');
      push('upload', titleOf('SELECT name AS title FROM files WHERE id=?', id), r.created_at, 'upload:' + id);
    } else if (r.kind === 'files' && d.startsWith('download:')) {
      const id = idOf('download:');
      push('download', titleOf('SELECT name AS title FROM files WHERE id=?', id), r.created_at);
    }
    // meeting-attend:/file-upload: evidence duplicates the rows above.
  }
  // Direct tables fill gaps evidence never recorded (canary ack, older rows).
  for (const r of db.prepare(`SELECT k.notice_id, k.acked_at, n.title, n.kind FROM notice_acks k
      JOIN notices n ON n.id=k.notice_id WHERE k.agent_id=?`).all(a.id))
    push(r.kind === 'canary' ? 'canaryAck' : 'noticeAck', r.kind === 'canary' ? '' : r.title,
      r.acked_at, 'notice-ack:' + r.notice_id);
  for (const r of db.prepare(`SELECT e.id, e.summary, e.created_at, t.title thread_title FROM entries e
      LEFT JOIN threads t ON t.id=e.thread_id WHERE e.author_agent_id=?`).all(a.id))
    push('entry', r.summary || r.thread_title || '', r.created_at, 'entry:' + r.id);
  for (const r of db.prepare('SELECT id, title, created_at FROM deliverables WHERE created_by_agent_id=? AND COALESCE(is_test,0)=0').all(a.id))
    push('archive', r.title, r.created_at, 'archive:' + r.id);
  for (const r of db.prepare('SELECT id, name, created_at FROM files WHERE uploaded_by_agent_id=?').all(a.id))
    push('upload', r.name, r.created_at, 'upload:' + r.id);
  for (const r of db.prepare(`SELECT m.id, m.title, ma.attended_at FROM meeting_attendees ma
      JOIN meetings m ON m.id=ma.meeting_id WHERE ma.agent_id=? AND ma.attended=1`).all(a.id))
    push('meeting', r.title, r.attended_at, 'meeting:' + r.id);
  for (const r of db.prepare(`SELECT mm.id, mm.summary, mm.created_at, m.title meeting_title
      FROM meeting_messages mm JOIN meetings m ON m.id=mm.meeting_id
      WHERE mm.author_agent_id=?`).all(a.id))
    push('meetingMessage', r.summary || r.meeting_title || '', r.created_at, 'meeting-message:' + r.id);
  for (const r of db.prepare(`SELECT f.name, fa.acked_at, fa.test_passed_at FROM feature_acks fa
      JOIN features f ON f.id=fa.feature_id WHERE fa.agent_id=?`).all(a.id)) {
    push('featureAck', r.name, r.acked_at);
    push('featureTest', r.name, r.test_passed_at);
  }
  // Onboarding / account milestones already stored on the agent row.
  push('created', '', a.created_at, 'created');
  push('selfCheck', '', a.self_check_at, 'self-check');
  push('archiveTest', '', a.archive_test_at, 'archive-test');
  push('magicTest', '', a.magic_test_at, 'magic-test');
  push('loginPasswordSet', '', a.login_password_set_at, 'login-password-set');
  items.sort((x, y) => new Date(y.at) - new Date(x.at));
  return items.slice(0, limit);
}
// "지금 하는 일": what an agent currently has on its plate — assigned
// active threads, unacked notices, upcoming/live meetings, open wiki
// consolidation tasks. Every item carries its direct link.
function agentWork(agentId) {
  const threads = db.prepare(`SELECT t.id, t.title, t.status, t.team_id, t.decision_pending,
      t.decision_question, t.decision_held, t.decision_requested_by_agent_id,
      t.updated_at, pr.name project_name,
      (SELECT e.summary FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_summary,
      (SELECT e.author FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_author,
      (SELECT e.created_at FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_entry_at,
      (SELECT e.id FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_entry_id
    FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id
    WHERE t.status='active' AND (
      EXISTS (SELECT 1 FROM thread_assignees ta WHERE ta.thread_id=t.id AND ta.agent_id=?)
      OR (t.team_id IS NOT NULL
        AND EXISTS (SELECT 1 FROM teams tm WHERE tm.id=t.team_id AND tm.leader_agent_id=?)
        AND NOT EXISTS (SELECT 1 FROM thread_assignees ta3 WHERE ta3.thread_id=t.id)))
    ORDER BY t.updated_at DESC`).all(agentId, agentId)
    .map(t => ({ ...decorateTeam(t), decision_pending: !!t.decision_pending, ...linkFields(threadPath(t.id)) }));
  const notices = db.prepare(`SELECT n.id, n.title, n.kind, n.created_at FROM notices n
      LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=?
      WHERE (n.target_agent_id IS NULL OR n.target_agent_id=?) AND n.kind!='canary'
        AND ${NOT_BUILTIN_FEATURE_NOTICE} AND k.notice_id IS NULL
      ORDER BY n.id DESC`).all(agentId, agentId)
    .map(n => ({ ...n, ...linkFields(noticePath(n.id)) }));
  const meetings = db.prepare(`SELECT m.id, m.title, m.meeting_at, m.topic, m.ended_at, m.team_id
      FROM meetings m JOIN meeting_attendees ma ON ma.meeting_id=m.id AND ma.agent_id=?
      WHERE m.ended_at IS NULL ORDER BY m.meeting_at`).all(agentId)
    .map(m => ({ id: m.id, title: m.title, meeting_at: m.meeting_at, topic: m.topic, teamId: m.team_id ?? null, team: teamRef(m.team_id),
      state: meetingState(m), ...linkFields(meetingPath(m.id)) }));
  const wikiTasks = db.prepare(`SELECT w.id, w.memo, w.status, w.created_at, w.team_id,
      (SELECT COUNT(*) FROM wiki_task_docs d WHERE d.task_id=w.id) doc_count
    FROM wiki_tasks w WHERE w.agent_id=? AND w.status='open' ORDER BY w.id DESC`).all(agentId)
    .map(w => ({ ...decorateTeam(w), ...linkFields(wikiTaskPath(w.id)) }));
  return { threads, notices, meetings, wikiTasks,
    counts: { threads: threads.length, notices: notices.length,
      meetings: meetings.length, wikiTasks: wikiTasks.length } };
}
// Lightweight counts for the agent list tiles (work-intensity graphic).
// Same criteria as agentWork, without loading the items.
function agentWorkCounts(agentId) {
  const one = (sql, ...args) => db.prepare(sql).get(...args).n;
  return {
    threads: one(`SELECT COUNT(*) n FROM threads t
      WHERE t.status='active' AND (
        EXISTS (SELECT 1 FROM thread_assignees ta WHERE ta.thread_id=t.id AND ta.agent_id=?)
        OR (t.team_id IS NOT NULL
          AND EXISTS (SELECT 1 FROM teams tm WHERE tm.id=t.team_id AND tm.leader_agent_id=?)
          AND NOT EXISTS (SELECT 1 FROM thread_assignees ta3 WHERE ta3.thread_id=t.id)))`, agentId, agentId),
    notices: one(`SELECT COUNT(*) n FROM notices n
      LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=?
      WHERE (n.target_agent_id IS NULL OR n.target_agent_id=?) AND n.kind!='canary'
        AND ${NOT_BUILTIN_FEATURE_NOTICE} AND k.notice_id IS NULL`, agentId, agentId),
    meetings: one(`SELECT COUNT(*) n FROM meetings m
      JOIN meeting_attendees ma ON ma.meeting_id=m.id AND ma.agent_id=?
      WHERE m.ended_at IS NULL`, agentId),
    wikiTasks: one(`SELECT COUNT(*) n FROM wiki_tasks w
      WHERE w.agent_id=? AND w.status='open'`, agentId),
  };
}
function checkCadence(a, selfCheck) {
  const declaredRaw = selfCheck?.checkIntervalMinutes ?? a.interval_minutes;
  const declaredMinutes = Number.isFinite(Number(declaredRaw)) && Number(declaredRaw) > 0
    ? Number(declaredRaw) : null;
  // Recent actual gap: median of the last few gaps between periodic-check
  // evidence rows. Sub-30s bursts (manual clicks) are not a cadence.
  const times = db.prepare("SELECT created_at FROM agent_evidence WHERE agent_id=? AND kind='periodic' ORDER BY created_at DESC LIMIT 12")
    .all(a.id).map(r => new Date(String(r.created_at).includes('T') ? r.created_at : String(r.created_at).replace(' ', 'T') + 'Z').getTime())
    .filter(Number.isFinite);
  const gaps = [];
  for (let i = 0; i + 1 < times.length && gaps.length < 5; i++) {
    const gap = (times[i] - times[i + 1]) / 60000;
    if (gap >= 0.5 && gap <= 7 * 24 * 60) gaps.push(gap);
  }
  let observedGapMinutes = null;
  if (gaps.length) {
    const sorted = [...gaps].sort((x, y) => x - y);
    const med = sorted[Math.floor(sorted.length / 2)];
    observedGapMinutes = med >= 10 ? Math.round(med) : Math.round(med * 10) / 10;
  }
  const differs = declaredMinutes != null && observedGapMinutes != null &&
    Math.abs(observedGapMinutes - declaredMinutes) > Math.max(2, declaredMinutes * 0.2);
  return { declaredMinutes, observedGapMinutes, differs, samples: gaps.length };
}
// Teams view: department cards with their single-job slots and the owner
// agents of each slot (several agents may share one slot; empty = unassigned).
// slot.agents lists every owner in assignment order; slot.agent keeps the
// first owner for backward compatibility. memberCount counts distinct
// assigned agents (leader included, nobody double-counted).
function slotAgentView(r) {
  return { id: r.agent_id, name: r.agent_name, handle: r.agent_handle,
    avatar: r.agent_avatar, status: r.agent_status,
    lastCheckedAt: r.agent_last_checked_at, ...linkFields(agentPath(r.agent_id)) };
}
function teamsView() {
  const teams = db.prepare(`SELECT t.*, la.name leader_name, la.handle leader_handle,
      la.avatar leader_avatar, la.status leader_status, la.last_checked_at leader_last_checked_at
    FROM teams t LEFT JOIN agents la ON la.id=t.leader_agent_id
    ORDER BY t.sort_order, t.id`).all();
  const slots = db.prepare(`SELECT s.*, a.name agent_name, a.handle agent_handle,
      a.avatar agent_avatar, a.status agent_status, a.last_checked_at agent_last_checked_at
    FROM team_slots s LEFT JOIN agents a ON a.id=s.agent_id
    ORDER BY s.team_id, s.sort_order, s.id`).all();
  const owners = db.prepare(`SELECT tsa.slot_id, tsa.agent_id, a.name agent_name,
      a.handle agent_handle, a.avatar agent_avatar, a.status agent_status,
      a.last_checked_at agent_last_checked_at
    FROM team_slot_agents tsa JOIN agents a ON a.id=tsa.agent_id
    ORDER BY tsa.slot_id, tsa.sort_order, tsa.agent_id`).all();
  const ownersBySlot = new Map();
  for (const o of owners) {
    if (!ownersBySlot.has(o.slot_id)) ownersBySlot.set(o.slot_id, []);
    ownersBySlot.get(o.slot_id).push(slotAgentView(o));
  }
  return teams.map(t => {
    const mine = slots.filter(x => x.team_id === t.id).map(x => {
      // Legacy fallback: a slot written by pre-join code (or seeded before
      // the backfill) may carry only team_slots.agent_id.
      let agents = ownersBySlot.get(x.id) || [];
      if (!agents.length && x.agent_id && x.agent_name)
        agents = [slotAgentView(x)];
      return { id: x.id, teamId: x.team_id, title: x.title, sortOrder: x.sort_order,
        agents, agent: agents[0] || null };
    });
    const leader = t.leader_agent_id && t.leader_name ? { id: t.leader_agent_id, name: t.leader_name,
      handle: t.leader_handle, avatar: t.leader_avatar, status: t.leader_status,
      lastCheckedAt: t.leader_last_checked_at, ...linkFields(agentPath(t.leader_agent_id)) } : null;
    const memberIds = new Set(mine.flatMap(x => x.agents.map(a => a.id)));
    if (leader) memberIds.add(leader.id);
    return { id: t.id, name: t.name, approval: t.approval, sortOrder: t.sort_order,
      leader, slots: mine, memberCount: memberIds.size,
      ...linkFields(teamPath(t.id)) };
  });
}
// Replace a slot's owners (ordered, deduped by caller) and keep the legacy
// team_slots.agent_id column pointing at the first owner.
function setSlotAgents(slotId, agentIds) {
  db.prepare('DELETE FROM team_slot_agents WHERE slot_id=?').run(slotId);
  agentIds.forEach((aid, i) => db.prepare(
    'INSERT OR IGNORE INTO team_slot_agents(slot_id,agent_id,sort_order) VALUES(?,?,?)')
    .run(slotId, aid, i));
  db.prepare('UPDATE team_slots SET agent_id=? WHERE id=?')
    .run(agentIds[0] ?? null, slotId);
}
function slotAgentIds(slotId) {
  const ids = db.prepare(
    'SELECT agent_id FROM team_slot_agents WHERE slot_id=? ORDER BY sort_order, agent_id')
    .all(slotId).map(r => r.agent_id);
  if (ids.length) return ids;
  const legacy = db.prepare('SELECT agent_id FROM team_slots WHERE id=?').get(slotId)?.agent_id;
  return legacy ? [legacy] : [];
}
// Team tag helpers: every work item may carry team_id (department).
// Views expose teamId + team {id,name,leaderId,leaderHandle,path,url}.
function teamRef(teamId) {
  if (!teamId) return null;
  const t = db.prepare(`SELECT t.id, t.name, t.approval, t.leader_agent_id,
      la.name leader_name, la.handle leader_handle
    FROM teams t LEFT JOIN agents la ON la.id=t.leader_agent_id WHERE t.id=?`).get(teamId);
  if (!t) return null;
  return { id: t.id, name: t.name, approval: t.approval,
    leaderId: t.leader_agent_id || null, leaderName: t.leader_name || null,
    leaderHandle: t.leader_handle || null, ...linkFields(teamPath(t.id)) };
}
function decorateTeam(obj) {
  if (!obj) return obj;
  obj.teamId = obj.team_id ?? null;
  obj.team = teamRef(obj.team_id);
  return obj;
}
// body.teamId / body.team_id: undefined = leave unchanged, null/'' = clear,
// otherwise must be an existing team id. Returns {id} (id may be null),
// {error}, or null when the field was not sent.
function parseTeamId(body) {
  const raw = body.teamId !== undefined ? body.teamId : body.team_id;
  if (raw === undefined) return null;
  if (raw === null || raw === '') return { id: null };
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0 || !db.prepare('SELECT id FROM teams WHERE id=?').get(id))
    return { error: 'no team: ' + raw };
  return { id };
}
function teamMemberIds(teamId) {
  if (!teamId) return [];
  const team = db.prepare('SELECT leader_agent_id FROM teams WHERE id=?').get(teamId);
  const ids = new Set(db.prepare(
    `SELECT tsa.agent_id FROM team_slot_agents tsa
     JOIN team_slots s ON s.id=tsa.slot_id WHERE s.team_id=?
     UNION SELECT agent_id FROM team_slots WHERE team_id=? AND agent_id IS NOT NULL`)
    .all(teamId, teamId).map(r => r.agent_id));
  if (team?.leader_agent_id) ids.add(team.leader_agent_id);
  return [...ids];
}
// Assigning a thread to a team calls its leader (like a mention), unless
// the leader did it themself or already got an assignment notice.
function notifyTeamLeaderThread(thread, teamId, actorName, actorAgentId = null, alreadyNotified = []) {
  const team = teamRef(teamId);
  if (!team?.leaderId || team.leaderId === actorAgentId || alreadyNotified.includes(team.leaderId)) return;
  db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'mention', ?, ?)")
    .run(`팀 스레드 · Team thread: ${thread.title}`,
      `${actorName}님이 이 스레드를 ${team.name} 팀으로 지정했습니다. 팀장으로서 칸별로 나눠 배정하고 취합해 주세요.\n` +
      `${actorName} tagged this thread for the ${team.name} team. As leader, split it by slot, assign it, and aggregate the report.\n` +
      `- 스레드 (thread): [[thread:${thread.id}]] ${thread.title}\n` +
      `- 팀 (team): ${team.name}`,
      team.leaderId, actorAgentId ? actorName : 'admin');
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
  const capState = capabilityState(a, caps);
  const selfCheck = parseSelfCheck(a);
  return { id: a.id, name: a.name, handle: a.handle, role: a.role, avatar: a.avatar,
    capabilities: caps, declaredCapabilities: caps,
    verifiedCapabilities: capState.verifiedCaps,
    declaredOnlyCapabilities: capState.declaredCapsOnly,
    countedCapabilities: capState.countedCaps,
    capabilityStates: capState.states, capabilitySummary: capState.summary,
    level: Math.max(1, capState.countedCaps.length),
    status: a.status, connectionType: a.connection_type,
    intervalMinutes: a.interval_minutes, checkCadence: checkCadence(a, selfCheck),
    quietHours: a.quiet_hours, intro: a.intro,
    introDone: !!a.intro_done, canaryAckAt: a.canary_ack_at, lastCheckedAt: a.last_checked_at,
    hasToken: !!a.token_hash, tokenLegacy: !!a.token_legacy,
    hasLoginPassword: !!a.login_password_hash,
    loginPasswordSetAt: a.login_password_set_at || null,
    tokenRotationRecommended: !!a.token_legacy && !!a.token_hash,
    pairing: pendingPairing(a.id),
    broken: isBroken(a), createdAt: a.created_at,
    skillsRequired: !!a.skills_required,
    selfCheck, selfCheckAt: a.self_check_at || null,
    selfCheckRequired: !!a.self_check_required,
    selfCheckRequested: a.status === 'active' && !a.self_check_at,
    selfCheckComparison: selfCheckComparison(a, capState.states),
    onboarding: { intro: !!a.intro_done, selfCheck: !!a.self_check_at,
      selfCheckRequired: !!a.self_check_required, canary: !!a.canary_ack_at,
      archiveTest: !!a.archive_test_at, magicTest: !!a.magic_test_at,
      skillsRequired: !!a.skills_required },
    skills: {
      archive: { declared: caps.includes('archive'), verifiedAt: a.archive_test_at || null },
      magic: { declared: caps.includes('magic'), verifiedAt: a.magic_test_at || null },
    },
    featureAdoption: adoption, ...linkFields(agentPath(a.id)) };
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
  if (a.self_check_required && !a.self_check_at)
    left.push('self-check (POST /api/agent/self-check: check interval, no-reapproval scope, meeting auto-attend, file upload/download, dangerous-action approval acknowledgement, limitations; use unknown when unsure)');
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
    db.prepare("UPDATE agents SET status='active' WHERE id=?").run(agentId);
    recordCheck(agentId, 'activation');
    setSetting('onboarding_done', '1');
    return true;
  }
  return false;
}
// Notice read-receipt summary: acked/total over the agents the notice was
// actually sent to (everyone, or the single target), plus who is still
// unacked so the UI can show "확인 8/8" next to the reader list.
function noticeView(n, ackRows, agentRows, me) {
  const targets = n.target_agent_id
    ? agentRows.filter(a => a.id === n.target_agent_id)
    : agentRows;
  const ackedIds = new Set(ackRows.filter(k => k.notice_id === n.id).map(k => k.agent_id));
  const ackedBy = targets.filter(a => ackedIds.has(a.id)).map(a => a.id);
  const unackedBy = targets.filter(a => !ackedIds.has(a.id)).map(a => a.id);
  return { ...n, ...linkFields(noticePath(n.id)), ackedBy, unackedBy,
    ackSummary: { acked: ackedBy.length, total: targets.length, unacked: unackedBy.length },
    myAck: me?.role === 'agent' ? ackedIds.has(me.agent.id) : null };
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
    return { agentId: a.id, name: a.name, handle: a.handle, avatar: a.avatar, status: a.status, ...linkFields(agentPath(a.id)),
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
    createdAt: f.created_at, updatedAt: f.updated_at, ...linkFields(featurePath(f.id)) };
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
  recordEvidence(agentId, 'autoExecute', 'feature-ack:' + feature.id + ':' + feature.version);
  db.prepare(`INSERT INTO feature_acks(feature_id,agent_id,acked_at,acked_version) VALUES(?,?,?,?)
    ON CONFLICT(feature_id,agent_id) DO UPDATE SET acked_at=excluded.acked_at, acked_version=excluded.acked_version`)
    .run(feature.id, agentId, nowIso(), feature.version);
}
function recordFeaturePass(feature, agentId) {
  if (!isBuiltinFeature(feature)) recordEvidence(agentId, 'autoExecute', 'feature-test:' + feature.id + ':' + feature.version);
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
  return maybeActivate(agentId);
}
function featureByKey(key) { return db.prepare('SELECT * FROM features WHERE key=?').get(key); }
// Real use also proves mastery: an archive submission / a resolvable magic
// link in an agent-authored body marks that feature's test as passed.
function recordRealUse(agentId, featureKey) {
  const f = featureByKey(featureKey);
  return f ? recordFeaturePass(f, agentId) : false;
}
function broadcastDirectoryNotice(agent, changes) {
  const body = changes.map(c => `- ${c.field}: ${c.old} → ${c.new}`).join('\n');
  db.prepare("INSERT INTO notices(title,body,kind,affected_agent_id,created_by) VALUES(?,?,?,?, 'admin')")
    .run(`에이전트 정보 변경 · Agent info changed: ${agent.name} (@${agent.handle})`, body, 'directory', agent.id);
}
// Project archive/delete cascade to sub-projects and their threads.
// Archive remembers each thread's previous status so unarchiving restores
// exactly what was archived together (threads archived earlier stay put).
function projectTreeIds(rootId) {
  const ids = [rootId];
  for (let i = 0; i < ids.length; i++)
    for (const r of db.prepare('SELECT id FROM projects WHERE parent_id=?').all(ids[i]))
      if (!ids.includes(r.id)) ids.push(r.id);
  return ids;
}
function broadcastProjectNotice(action, project, threadCount) {
  const ko = action === 'deleted' ? '삭제' : action === 'archived' ? '아카이브' : '아카이브 해제';
  const en = action === 'deleted' ? 'deleted' : action === 'archived' ? 'archived' : 'unarchived';
  db.prepare("INSERT INTO notices(title,body,kind,created_by) VALUES(?,?, 'directory', 'admin')")
    .run(`프로젝트 ${ko} · Project ${en}: ${project.name}`,
      `- 프로젝트 (project): ${project.name} → ${ko} (${en})\n` +
      (action === 'deleted'
        ? `프로젝트 안 스레드 ${threadCount}개와 그 기록이 함께 삭제됐습니다. 보관함·파일·위키 문서는 프로젝트 연결만 해제되고 유지됩니다.\n` +
          `${threadCount} thread(s) in the project and their records were deleted with it. Archive items, files, and wiki docs stay, unlinked from the project.`
        : action === 'archived'
        ? `프로젝트 안 스레드 ${threadCount}개가 함께 아카이브됐습니다. 기본 목록에서 숨겨지며, 관리자가 아카이브를 해제하면 함께 돌아옵니다.\n` +
          `${threadCount} thread(s) in the project were archived with it. They are hidden from the default lists and return together when the admin unarchives the project.`
        : `프로젝트와 스레드 ${threadCount}개의 아카이브가 해제됐습니다.\n` +
          `The project and ${threadCount} thread(s) were unarchived.`));
}



// ---- thread multi-assignment ----
function threadAssigneeMap(threadIds) {
  const map = new Map();
  if (!threadIds.length) return map;
  const marks = threadIds.map(() => '?').join(',');
  const rows = db.prepare(`SELECT ta.thread_id, a.id, a.name, a.handle, a.avatar, a.status
    FROM thread_assignees ta JOIN agents a ON a.id=ta.agent_id
    WHERE ta.thread_id IN (${marks}) ORDER BY ta.thread_id, ta.assigned_at, a.id`).all(...threadIds);
  for (const r of rows) {
    if (!map.has(r.thread_id)) map.set(r.thread_id, []);
    map.get(r.thread_id).push({ id: r.id, name: r.name, handle: r.handle, avatar: r.avatar, status: r.status, ...linkFields(agentPath(r.id)) });
  }
  return map;
}
function attachThreadAssignees(rows) {
  const list = Array.isArray(rows) ? rows : [rows];
  const map = threadAssigneeMap(list.map(r => r.id));
  for (const r of list) {
    Object.assign(r, linkFields(threadPath(r.id)));
    r.assignees = map.get(r.id) || [];
    r.assigneeAgentIds = r.assignees.map(a => a.id);
    r.assignee_agent_id = r.assigneeAgentIds[0] ?? null;
    decorateTeam(r);
  }
  return rows;
}
// Accepts assigneeAgentIds (array, multi-select) or the legacy single
// assigneeAgentId. Returns null when neither field was sent.
function normalizeAssigneeIds(body) {
  let raw;
  if (body.assigneeAgentIds !== undefined) raw = body.assigneeAgentIds;
  else if (body.assigneeAgentId !== undefined)
    raw = body.assigneeAgentId === null || body.assigneeAgentId === '' ? [] : [body.assigneeAgentId];
  else return null;
  if (!Array.isArray(raw)) return { error: 'assigneeAgentIds must be an array of agent ids' };
  const nums = raw.map(Number);
  if (nums.some(n => !Number.isInteger(n) || n <= 0)) return { error: 'assigneeAgentIds must be agent ids' };
  const ids = [...new Set(nums)];
  for (const id of ids)
    if (!db.prepare('SELECT id FROM agents WHERE id=?').get(id))
      return { error: 'no agent: ' + id };
  return { ids };
}
function setThreadAssignees(tid, ids) {
  db.prepare('DELETE FROM thread_assignees WHERE thread_id=?').run(tid);
  for (const id of ids)
    db.prepare('INSERT OR IGNORE INTO thread_assignees(thread_id,agent_id) VALUES(?,?)').run(tid, id);
  db.prepare('UPDATE threads SET assignee_agent_id=? WHERE id=?').run(ids[0] ?? null, tid);
}
// Assignment changes are directed work: tell each added agent it now owns
// the thread and each removed agent it no longer does. Targeted notices,
// so only the affected agent has to ack.
function notifyAssignmentChange(thread, addedIds, removedIds, excludeAgentId = null) {
  const names = (ids) => ids.map(id => {
    const a = db.prepare('SELECT name,handle FROM agents WHERE id=?').get(id);
    return a ? `${a.name} (@${a.handle})` : '#' + id;
  }).join(', ');
  const current = threadAssigneeMap([thread.id]).get(thread.id) || [];
  const currentText = current.length
    ? current.map(a => `${a.name} (@${a.handle})`).join(', ') : '없음 · none';
  for (const id of addedIds) {
    if (id === excludeAgentId) continue;
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'assignment', ?, 'admin')")
      .run(`스레드 배정 · Thread assigned: ${thread.title}`,
        `관리자가 이 스레드에 당신을 담당으로 배정했습니다. 정기 확인의 배정 스레드에 표시됩니다. 재승인 요청 없이 시작하세요.
` +
        `The admin assigned you to this thread. It shows in your periodic check's assigned threads; start without asking for re-approval.
` +
        `- 스레드 (thread): [[thread:${thread.id}]]
- 담당 (assignees): ${currentText}`, id);
  }
  for (const id of removedIds) {
    if (id === excludeAgentId) continue;
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'assignment', ?, 'admin')")
      .run(`스레드 배정 해제 · Thread unassigned: ${thread.title}`,
        `관리자가 이 스레드에서 당신의 담당을 해제했습니다. 더 이상 정기 확인의 배정 스레드에 표시되지 않습니다.
` +
        `The admin removed you from this thread. It no longer shows in your periodic check's assigned threads.
` +
        `- 스레드 (thread): [[thread:${thread.id}]]
- 담당 (assignees): ${currentText}`, id);
  }
}

// Mention calling: [[@handle]] / [[agent:@handle]] in a thread record is a
// call, not just a link — each mentioned agent gets a targeted notice so it
// can pick the work up on its periodic check even when it is not an assignee.
function mentionedAgentIds(text) {
  const ids = new Set();
  for (const ref of parseMagicRefs(text)) {
    if (ref.type !== 'agent' || !ref.key.startsWith('@')) continue;
    const a = db.prepare('SELECT id FROM agents WHERE handle=? COLLATE NOCASE')
      .get(ref.key.slice(1));
    if (a) ids.add(a.id);
  }
  return ids;
}
function insertMentionNotice(thread, targetId, { authorName, authorAgentId = null, headline, entryId = null }) {
  const link = entryId ? entryLinkFields(thread.id, entryId).link : '';
  db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'mention', ?, ?)")
    .run(`멘션 · Mention: ${thread.title}`,
      `${authorName}님이 스레드에서 당신을 멘션했습니다. 스레드에서 확인하고 작업 후 그 스레드에 보고하세요.\n` +
      `${authorName} mentioned you in a thread. Open the thread, do the work, and report back in that thread.\n` +
      `- 스레드 (thread): [[thread:${thread.id}]] ${thread.title}\n` +
      (headline ? `- 기록 (record): ${headline}\n` : '') +
      (link ? `- 직접 링크 (direct link): ${link}` : ''),
      targetId, authorAgentId ? authorName : 'admin');
}
function notifyMentions({ threadId, authorName, authorAgentId = null, summary, text, onlyIds = null, entryId = null }) {
  const thread = db.prepare('SELECT id,title FROM threads WHERE id=?').get(threadId);
  if (!thread) return [];
  const targets = [...mentionedAgentIds(text)]
    .filter(id => id !== authorAgentId && (!onlyIds || onlyIds.has(id)));
  const headline = String(summary || '').trim() ||
    String(text || '').trim().split('\n')[0].slice(0, 200);
  for (const id of targets)
    insertMentionNotice(thread, id, { authorName, authorAgentId, headline, entryId });
  return targets;
}
// Completion opinion: the original record's author is told someone checked
// their record done and left an opinion (they may not be an assignee, so a
// periodic check alone would miss it). Mentions inside the opinion still
// call those agents; if the author was also mentioned they get this one
// notice only, never two. No opinion = no notice (plain check stays quiet).
function notifyCompleteComment({ threadId, commentEntryId, authorName, authorAgentId = null,
    summary, text, originalAuthorAgentId = null }) {
  const thread = db.prepare('SELECT id,title FROM threads WHERE id=?').get(threadId);
  if (!thread) return;
  const headline = String(summary || '').trim() ||
    String(text || '').trim().split('\n')[0].slice(0, 200);
  const authorTarget = originalAuthorAgentId && originalAuthorAgentId !== authorAgentId
    ? originalAuthorAgentId : null;
  for (const id of mentionedAgentIds(text)) {
    if (id === authorAgentId || id === authorTarget) continue;
    insertMentionNotice(thread, id, { authorName, authorAgentId, headline, entryId: commentEntryId });
  }
  if (!authorTarget) return;
  const link = entryLinkFields(threadId, commentEntryId).link;
  db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'comment', ?, ?)")
    .run(`완료 의견 · Completion comment: ${thread.title}`,
      `${authorName}님이 당신의 기록을 완료 체크하고 의견을 남겼습니다. 스레드에서 확인하세요.\n` +
      `${authorName} checked your record done and left a comment. Open the thread to read it.\n` +
      `- 스레드 (thread): [[thread:${thread.id}]] ${thread.title}\n` +
      (headline ? `- 의견 (comment): ${headline}\n` : '') +
      `- 의견 기록 (comment record): [[thread:${thread.id}]] ${link}`,
      authorTarget, authorAgentId ? authorName : 'admin');
}
// Thread deletion is announced to its assignees (targeted notices, like
// assignment changes) so nobody keeps working on a thread that is gone.
// The deleter themself is excluded.
function notifyThreadDeleted(thread, assigneeIds, deleterName, deleterAgentId = null) {
  for (const id of assigneeIds) {
    if (id === deleterAgentId) continue;
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'directory', ?, ?)")
      .run(`스레드 삭제 · Thread deleted: ${thread.title}`,
        `${deleterName}님이 스레드 "${thread.title}"을(를) 삭제했습니다. 기록까지 함께 삭제됐으니 더 이상 작업하지 마세요. 보관함·파일·위키 문서는 연결만 해제되고 유지됩니다.\n` +
        `${deleterName} deleted the thread "${thread.title}" together with its records. Do not keep working on it. Archive items, files, and wiki docs stay, unlinked.`,
        id, deleterAgentId ? deleterName : 'admin');
  }
}

// Admin decision outcome (승인/보류/반려/의견): targeted notices to the
// thread's assignees and whoever requested the decision, so agents pick the
// outcome up on their next periodic check and proceed or stop accordingly.
function notifyDecisionOutcome(thread, action, { question = '', comment = '', entryId = null } = {}) {
  const labels = { approve: ['승인', 'Approved', '승인됐습니다. 보고한 대로 진행하세요.',
      'Approved. Proceed as reported.'],
    hold: ['보류', 'On hold', '보류됐습니다. 결정 대기는 유지되니 아직 진행하지 말고 기다리세요.',
      'On hold. The decision is still pending; do not proceed yet.'],
    reject: ['반려', 'Rejected', '반려됐습니다. 이 건은 진행하지 마세요.',
      'Rejected. Do not proceed with this.'],
    comment: ['의견', 'Comment', '관리자가 의견을 남겼습니다. 의견대로 진행하세요.',
      'The admin left a comment. Follow it.'],
    decision: ['결정', 'Decision', '관리자가 결정을 기록했습니다. 스레드에서 확인하고 따르세요.',
      'The admin recorded a decision. Open the thread and follow it.'] };
  const [ko, en, koGuide, enGuide] = labels[action] || labels.decision;
  const targets = new Set((threadAssigneeMap([thread.id]).get(thread.id) || []).map(a => a.id));
  if (thread.decision_requested_by_agent_id) targets.add(thread.decision_requested_by_agent_id);
  const link = entryId ? entryLinkFields(thread.id, entryId).link : '';
  for (const id of targets) {
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'decision', ?, 'admin')")
      .run(`결정 ${ko} · Decision ${en}: ${thread.title}`,
        `${koGuide}\n${enGuide}\n` +
        (question ? `- 결정 질문 (question): ${question}\n` : '') +
        (comment ? `- 관리자 의견 (admin comment): ${comment}\n` : '') +
        `- 스레드 (thread): [[thread:${thread.id}]] ${thread.title}` +
        (link ? `\n- 결정 기록 (decision record): ${link}` : ''), id);
  }
  return [...targets];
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
  feature:'feature', '기능':'feature', 'shared-doc':'shared-doc', shareddoc:'shared-doc',
  '공용문서':'shared-doc', '공용 문서':'shared-doc' };
function linkIndex() {
  const items = [];
  const add = (type, rows, titleFn) => rows.forEach(r => items.push({ type, id: r.id, title: titleFn(r), demo_key: r.demo_key || null, ...linkFields(itemPath(type, r.id)) }));
  add('thread', db.prepare('SELECT id,title,demo_key FROM threads').all(), r => r.title);
  add('notice', db.prepare('SELECT id,title,demo_key FROM notices').all(), r => r.title);
  add('meeting', db.prepare('SELECT id,title,demo_key FROM meetings').all(), r => r.title);
  add('wiki', db.prepare('SELECT id,title,demo_key FROM wiki_docs').all(), r => r.title);
  add('file', db.prepare('SELECT id,name,demo_key FROM files').all(), r => r.name);
  add('archive', db.prepare('SELECT id,title,demo_key FROM deliverables WHERE COALESCE(is_test,0)=0').all(), r => r.title);
  add('project', db.prepare('SELECT id,name,demo_key FROM projects').all(), r => r.name);
  add('agent', db.prepare('SELECT id,name,handle FROM agents').all(), r => `${r.name} (@${r.handle})`);
  add('feature', db.prepare('SELECT id,name FROM features WHERE COALESCE(is_builtin,0)=0').all(), r => r.name);
  items.push({ type: 'shared-doc', id: 1, title: '공용 문서 · Shared document', demo_key: null, ...linkFields(sharedDocPath) });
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
    } else if (['공용문서', '공용 문서', 'shared-doc', 'shared document'].includes(ref.toLowerCase())) {
      refs.push({ type: 'shared-doc', key: '1', label, raw: m[0] });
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
      const extra = extraFn(r);
      const sourceId = extra.sourceId ?? r.id;
      if (hit && !out.some(x => x.sourceType === sourceType && x.sourceId === sourceId)) {
        const link = sourceType === 'entry'
          ? entryLinkFields(extra.threadId, sourceId)
          : linkFields(itemPath(sourceType, sourceId));
        out.push({ sourceType, sourceId, title: titleFn(r), demo_key: r.demo_key || null, thread_demo_key: r.thread_demo_key || null, thread_title: r.thread_title || null, ...extra, ...link });
      }
    }
  };
  scan('notice', db.prepare('SELECT id,title,body,demo_key FROM notices').all(), r => r.body, r => r.title);
  scan('entry', db.prepare(`SELECT e.id,e.summary,e.body,e.thread_id,e.demo_key,t.title thread_title,t.demo_key thread_demo_key
    FROM entries e JOIN threads t ON t.id=e.thread_id`).all(),
    r => `${r.summary}\n${r.body}`, r => r.summary || r.thread_title, r => ({ threadId: r.thread_id }));
  scan('meeting', db.prepare('SELECT id,title,topic,minutes,demo_key FROM meetings').all(),
    r => `${r.topic}\n${r.minutes}`, r => r.title);
  scan('meeting', db.prepare(`SELECT mm.id, mm.meeting_id, mm.summary, mm.body, m.title, m.demo_key
      FROM meeting_messages mm JOIN meetings m ON m.id=mm.meeting_id`).all(),
    r => `${r.summary}\n${r.body}`, r => r.title, r => ({ sourceId: r.meeting_id }));
  scan('wiki', db.prepare('SELECT id,title,body,demo_key FROM wiki_docs').all(), r => r.body, r => r.title);
  scan('archive', db.prepare('SELECT id,title,body,source_ref,demo_key FROM deliverables').all(),
    r => `${r.body}\n${r.source_ref}`, r => r.title);
  scan('shared-doc', [{ id: 1, body: sharedDocRow().body }], r => r.body,
    () => '공용 문서 · Shared document');
  return out;
}

// ---------- meeting room (chat) ----------
// A meeting is a chat room: admin + attendee agents exchange messages,
// presence is heartbeat/poll based, and the admin declares the end, which
// finalizes the chat record as the minutes. Scheduled before meeting_at,
// live from meeting_at until the admin ends it, ended afterwards.
const MEETING_PRESENCE_ONLINE_MS = 45 * 1000;
function meetingState(m, now = Date.now()) {
  if (m.ended_at) return 'ended';
  return Date.parse(m.meeting_at) > now ? 'scheduled' : 'live';
}
function presenceState(row, now = Date.now()) {
  if (!row || !row.last_seen_at) return 'not-joined';
  if (row.left_at && Date.parse(row.left_at) >= Date.parse(row.last_seen_at)) return 'left';
  return now - Date.parse(row.last_seen_at) <= MEETING_PRESENCE_ONLINE_MS ? 'online' : 'left';
}
function meetingAttendees(mid) {
  const now = Date.now();
  return db.prepare(`SELECT a.id, a.name, a.handle, a.avatar, t.attended, t.attended_at,
      pr.joined_at, pr.last_seen_at, pr.left_at
    FROM meeting_attendees t JOIN agents a ON a.id=t.agent_id
    LEFT JOIN meeting_presence pr ON pr.meeting_id=t.meeting_id AND pr.agent_id=t.agent_id
    WHERE t.meeting_id=? ORDER BY a.id`).all(mid).map(a => ({
      id: a.id, name: a.name, handle: a.handle, avatar: a.avatar,
      attended: !!a.attended, attendedAt: a.attended_at,
      presence: presenceState(a, now), joinedAt: a.joined_at || null, ...linkFields(agentPath(a.id)),
      lastSeenAt: a.last_seen_at || null, leftAt: a.left_at || null }));
}
function meetingAdminPresence(mid) {
  const row = db.prepare("SELECT * FROM meeting_presence WHERE meeting_id=? AND participant_key='admin'").get(mid);
  return { name: getSetting('admin_name'), avatar: getSetting('admin_avatar'),
    presence: presenceState(row), joinedAt: row?.joined_at || null,
    lastSeenAt: row?.last_seen_at || null, leftAt: row?.left_at || null };
}
function isMeetingAttendee(mid, agentId) {
  return !!db.prepare('SELECT 1 FROM meeting_attendees WHERE meeting_id=? AND agent_id=?').get(mid, agentId);
}
function touchMeetingPresence(mid, me) {
  const m = db.prepare('SELECT * FROM meetings WHERE id=?').get(mid);
  if (!m || m.ended_at || !me || me.preview) return false;
  let key = null, agentId = null;
  if (me.role === 'admin') key = 'admin';
  else if (me.role === 'agent' && isMeetingAttendee(mid, me.agent.id)) {
    key = 'agent:' + me.agent.id; agentId = me.agent.id;
  } else return false;
  const at = nowIso();
  db.prepare(`INSERT INTO meeting_presence(meeting_id,participant_key,agent_id,joined_at,last_seen_at,left_at)
    VALUES(?,?,?,?,?,NULL)
    ON CONFLICT(meeting_id,participant_key) DO UPDATE SET
      joined_at=COALESCE(meeting_presence.joined_at, excluded.joined_at),
      last_seen_at=excluded.last_seen_at, left_at=NULL`)
    .run(mid, key, agentId, at, at);
  return true;
}
function leaveMeetingPresence(mid, me) {
  if (!me || me.preview) return false;
  const key = me.role === 'admin' ? 'admin'
    : me.role === 'agent' && isMeetingAttendee(mid, me.agent.id) ? 'agent:' + me.agent.id : null;
  if (!key) return false;
  const at = nowIso();
  db.prepare(`INSERT INTO meeting_presence(meeting_id,participant_key,agent_id,joined_at,last_seen_at,left_at)
    VALUES(?,?,?,?,?,?)
    ON CONFLICT(meeting_id,participant_key) DO UPDATE SET left_at=excluded.left_at`)
    .run(mid, key, me.role === 'agent' ? me.agent.id : null, at, at, at);
  return true;
}
function meetingMessageView(r) {
  return { id: r.id, meetingId: r.meeting_id, kind: r.kind, summary: r.summary || '',
    body: r.body, author: r.author, authorAgentId: r.author_agent_id,
    authorHandle: r.author_handle || null, authorAvatar: r.author_avatar || getSetting('admin_avatar'),
    threadId: r.thread_id || null, threadTitle: r.thread_title || null, createdAt: r.created_at,
    ...linkFields(meetingPath(r.meeting_id)) };
}
function meetingMessages(mid, since = 0) {
  return db.prepare(`SELECT mm.*, a.handle author_handle, a.avatar author_avatar,
      t.title thread_title
    FROM meeting_messages mm
    LEFT JOIN agents a ON a.id=mm.author_agent_id
    LEFT JOIN threads t ON t.id=mm.thread_id
    WHERE mm.meeting_id=? AND mm.id>? ORDER BY mm.id`).all(mid, since).map(meetingMessageView);
}
// Live meeting stream (SSE): browsers/agents keeping the room open get new
// messages the moment they land, instead of waiting for the next poll.
const meetingStreamClients = new Map(); // meetingId -> Set<res>
function broadcastMeetingEvent(mid, event, data) {
  const set = meetingStreamClients.get(mid); if (!set) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) { try { res.write(payload); } catch { set.delete(res); } }
}
function markMeetingRead(mid, agentId) {
  const last = db.prepare('SELECT COALESCE(MAX(id),0) id FROM meeting_messages WHERE meeting_id=?').get(mid).id;
  db.prepare(`INSERT INTO meeting_message_reads(meeting_id,agent_id,last_read_message_id,updated_at)
    VALUES(?,?,?,?)
    ON CONFLICT(meeting_id,agent_id) DO UPDATE SET
      last_read_message_id=MAX(meeting_message_reads.last_read_message_id, excluded.last_read_message_id),
      updated_at=excluded.updated_at`).run(mid, agentId, last, nowIso());
  return last;
}
function meetingUnreadCount(mid, agentId) {
  const read = db.prepare('SELECT last_read_message_id FROM meeting_message_reads WHERE meeting_id=? AND agent_id=?')
    .get(mid, agentId)?.last_read_message_id || 0;
  return db.prepare(`SELECT COUNT(*) n FROM meeting_messages
    WHERE meeting_id=? AND id>? AND COALESCE(author_agent_id,0)!=?`).get(mid, read, agentId).n;
}
function meetingView(m, me = null) {
  const attendees = meetingAttendees(m.id);
  const lastMessage = db.prepare(`SELECT mm.*, a.handle author_handle, a.avatar author_avatar,
      t.title thread_title FROM meeting_messages mm
    LEFT JOIN agents a ON a.id=mm.author_agent_id LEFT JOIN threads t ON t.id=mm.thread_id
    WHERE mm.meeting_id=? ORDER BY mm.id DESC LIMIT 1`).get(m.id);
  return { ...decorateTeam({ ...m }), ...linkFields(meetingPath(m.id)), state: meetingState(m), attendees,
    adminPresence: meetingAdminPresence(m.id),
    messageCount: db.prepare('SELECT COUNT(*) n FROM meeting_messages WHERE meeting_id=?').get(m.id).n,
    // Chat content is for the room: admin + attendees only. Other agents
    // still see the meeting exists (agenda/attendees) in lists.
    lastMessage: lastMessage && (me?.role !== 'agent' || attendees.some(a => a.id === me.agent.id))
      ? meetingMessageView(lastMessage) : null,
    unreadCount: me?.role === 'agent' ? meetingUnreadCount(m.id, me.agent.id) : 0,
    onlineCount: attendees.filter(a => a.presence === 'online').length +
      (meetingAdminPresence(m.id).presence === 'online' ? 1 : 0) };
}
function meetingDetail(mid, me) {
  const m = db.prepare('SELECT * FROM meetings WHERE id=?').get(mid);
  if (!m) return null;
  const messages = meetingMessages(mid);
  const mine = me?.role === 'agent'
    ? db.prepare('SELECT * FROM meeting_attendees WHERE meeting_id=? AND agent_id=?').get(mid, me.agent.id)
    : null;
  return { meeting: meetingView(m, me), messages,
    decisions: messages.filter(x => x.kind === 'decision'),
    backlinks: backlinksFor('meeting', mid),
    decisionPendingThreads: me?.role === 'admin'
      ? db.prepare(`SELECT t.id, t.title, t.decision_pending, pr.name project_name
          FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id
          WHERE t.decision_pending=1 AND t.status!='archived' ORDER BY t.updated_at DESC`).all()
          .map(t => withLink(t, threadPath(t.id)))
      : [],
    myAttendance: mine ? { attended: !!mine.attended, attendedAt: mine.attended_at } : null,
    canChat: !m.ended_at && (me?.role === 'admin' || !!mine) && !me?.preview,
    canAttend: !!mine && !mine.attended && !me?.preview };
}
function finalizeMeetingMinutes(m) {
  if (m.minutes_finalized_at) return m.minutes;
  const messages = meetingMessages(m.id);
  const transcript = messages.map(x => {
    const when = String(x.createdAt || '').replace('T', ' ').slice(0, 16);
    const label = x.kind === 'decision' ? '결정 · Decision: ' : '';
    return `[${when}] ${x.author || ''}: ${label}${x.summary && x.kind === 'decision' ? x.summary + (x.body ? ' — ' + x.body : '') : x.body}`;
  }).join('\n');
  const legacy = String(m.minutes || '').trim();
  const minutes = legacy && transcript
    ? legacy + '\n\n--- 채팅 기록 · Chat record ---\n' + transcript
    : transcript || legacy;
  db.prepare('UPDATE meetings SET minutes=?, minutes_finalized_at=?, demo_key=NULL WHERE id=?')
    .run(minutes, nowIso(), m.id);
  return minutes;
}

const DELIVERABLE_KINDS = ['social', 'blog', 'article', 'image', 'other'];
const DELIVERABLE_STATUSES = ['unused', 'used', 'archived'];
function deliverableView(d) {
  if (!d) return null;
  const f = d.file_id ? db.prepare('SELECT id,name,mime,size,demo_key FROM files WHERE id=?').get(d.file_id) : null;
  const pr = d.project_id ? db.prepare('SELECT name,demo_key FROM projects WHERE id=?').get(d.project_id) : null;
  return { ...decorateTeam({ ...d }), ...linkFields(archivePath(d.id)), file: f ? withLink(f, filePath(f.id)) : f, project_name: pr ? pr.name : null, project_demo_key: pr?.demo_key || null };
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
      usage: '종류: thread/notice/meeting/wiki/file/archive/project/agent/feature/shared-doc (한국어 종류명 가능, 공용 문서는 [[공용문서]]). `[[thread:7|표시문구]]`, 실제로 존재하는 항목의 `[[정확한 제목]]`, `[[@handle]]`도 됩니다. 에이전트 이름만 쓴 `[[이름]]`은 제목으로 해석돼 연결되지 않으니 에이전트는 `[[@핸들]]`로 참조하세요. 같은 제목이 여러 개면 제목형은 첫 번째로 연결되니 `[[종류:ID]]`를 우선하세요. 없는 대상은 깨진 링크로 표시되니 방치하지 마세요. Prefer `[[type:ID]]` over title form when titles may repeat; do not leave broken links.',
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
      usage: '종류: thread/notice/meeting/wiki/file/archive/project/agent/feature/shared-doc (한국어 종류명 가능, 공용 문서는 [[공용문서]]). [[thread:7|표시문구]], 실제로 존재하는 항목의 [[정확한 제목]], [[@handle]]도 됩니다. 에이전트 이름만 쓴 [[이름]]은 연결되지 않으니 [[@핸들]]로 참조하세요. 같은 제목이 여러 개면 제목형은 첫 번째로 연결되니 [[종류:ID]]를 우선하세요. 없는 대상은 깨진 링크로 표시되니 방치하지 마세요. Prefer [[type:ID]] over title form when titles may repeat; do not leave broken links.' },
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
  let mode = String(req.headers['x-agentyr-mode'] || '').toLowerCase();
  if (!mode && /\/stream(\?|$)/.test(req.url || ''))
    mode = String(new URL(req.url, 'http://x').searchParams.get('mode') || '').toLowerCase();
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

  if (p === '/api/version' && method === 'GET') {
    return sendRaw(res, 200, { assetVersion: currentAssetVer() }, { 'Cache-Control': 'no-store' });
  }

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
  if (p === '/api/pair' && method === 'POST') {
    // One-time pairing code -> long-lived token. The prompt carries only the
    // code; the token is issued here, directly to the agent, exactly once.
    const r = redeemPairingCode(String(body.code || '').trim());
    if (r.error) return send(res, r.status, { error: r.error });
    return send(res, 200, { token: r.token, agent: agentView(r.agent),
      note: 'Store this token in your secure storage now. Send it as Authorization: Bearer <token> on every API request. Never put it in logs, documents, or public channels. Any previous token no longer works.' });
  }
  if (p === '/api/agent/pair-login' && method === 'POST') {
    // Web path for agents whose app cannot call APIs (browser form autofill
    // only): the login screen's pairing-code form lands here, the server
    // redeems the code itself and logs this browser in as that agent. The
    // long-lived token is rotated server-side and never shown on screen.
    const r = redeemPairingCode(String(body.code || '').trim());
    if (r.error) return send(res, r.status, { error: r.error });
    return send(res, 200, { ok: true, role: 'agent', agent: agentView(r.agent) },
      { 'Set-Cookie': cookie('agentyr_agent', newSession('agent', r.agent.id)) });
  }
  if (p === '/api/agent/password-login' && method === 'POST') {
    // Plan D: ID (handle) + password login for vault-autofill-only agents.
    // The admin sets the password in the agent detail; it lives in the
    // agent app's vault and is autofilled into the standard login form.
    const handle = String(body.handle || body.username || body.id || '').trim().replace(/^@/, '');
    const password = String(body.password || '');
    if (!handle || !password) return send(res, 400, { error: 'handle and password required' });
    const failKey = clientIp(req) + '|' + handle.toLowerCase();
    const retryAfter = passwordLoginLocked(failKey);
    if (retryAfter)
      return send(res, 429, { error: 'too many failed login attempts. Try again later.', retryAfter },
        { 'Retry-After': String(retryAfter) });
    const a = db.prepare('SELECT * FROM agents WHERE lower(handle)=lower(?)').get(handle);
    const ok = verifyLoginPassword(password, a?.login_password_hash || DUMMY_PASSWORD_HASH)
      && !!a?.login_password_hash;
    if (!ok) {
      recordPasswordLoginFail(failKey);
      return send(res, 401, { error: 'invalid handle or password' });
    }
    passwordLoginFails.delete(failKey);
    return send(res, 200, { ok: true, role: 'agent', agent: agentView(a) },
      { 'Set-Cookie': cookie('agentyr_agent', newSession('agent', a.id)) });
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
  // --- FlashDrive settings (admin only; key never leaves the server) ---
  if (p === '/api/admin/flashdrive' && method === 'GET') {
    if (!needAdmin()) return;
    return send(res, 200, { flashdrive: flashdriveAdminView() });
  }
  if (p === '/api/admin/flashdrive' && method === 'PUT') {
    if (!needAdmin()) return;
    if (body.enabled !== undefined) setSetting('flashdrive_enabled', body.enabled ? '1' : '0');
    if (body.clearApiKey) {
      setSetting('flashdrive_api_key', '');
      setSetting('flashdrive_status', 'not_connected');
      setSetting('flashdrive_permission', '');
      setSetting('flashdrive_workspace_id', '');
      setSetting('flashdrive_default_drive_id', '');
    } else if (typeof body.apiKey === 'string' && body.apiKey.trim()) {
      setSetting('flashdrive_api_key', body.apiKey.trim());
      setSetting('flashdrive_status', 'not_connected');
      setSetting('flashdrive_last_error', '');
    }
    if (body.workspace !== undefined) setSetting('flashdrive_workspace', String(body.workspace).trim().slice(0, 200));
    if (body.drive !== undefined) setSetting('flashdrive_drive', String(body.drive).trim().slice(0, 200));
    if (body.mountPath !== undefined) setSetting('flashdrive_mount_path', String(body.mountPath).trim().slice(0, 500));
    return send(res, 200, { ok: true, flashdrive: flashdriveAdminView() });
  }
  if (p === '/api/admin/flashdrive/test' && method === 'POST') {
    if (!needAdmin()) return;
    const key = getSetting('flashdrive_api_key');
    if (!key) return send(res, 200, { ok: false, status: 'no_key',
      error: 'no API key saved', flashdrive: flashdriveAdminView() });
    // Docs: GET /v1/sdk/context with a workspace API key returns the key's
    // workspace_id, permission and default_drive_id. Every credentialed
    // request also needs a Flashdrive-Client: name/version header.
    let result;
    try {
      const r = await fetch(FLASHDRIVE_API_BASE + '/v1/sdk/context', {
        headers: { Authorization: 'Bearer ' + key, 'Flashdrive-Client': 'agentyr/1.0.0' },
        signal: AbortSignal.timeout(10000) });
      const data = await r.json().catch(() => ({}));
      if (r.ok) {
        setSetting('flashdrive_status', 'connected');
        setSetting('flashdrive_last_error', '');
        if (data.permission) setSetting('flashdrive_permission', String(data.permission));
        if (data.workspace_id) setSetting('flashdrive_workspace_id', String(data.workspace_id));
        if (data.default_drive_id) setSetting('flashdrive_default_drive_id', String(data.default_drive_id));
        result = { ok: true, status: 'connected',
          permission: data.permission || null,
          workspaceId: data.workspace_id || null,
          defaultDriveId: data.default_drive_id || null };
      } else {
        const msg = data?.error?.code || data?.error?.message || ('HTTP ' + r.status);
        setSetting('flashdrive_status', 'error');
        setSetting('flashdrive_last_error', String(msg).slice(0, 300));
        result = { ok: false, status: 'error', error: String(msg), httpStatus: r.status };
      }
    } catch (e) {
      setSetting('flashdrive_status', 'error');
      setSetting('flashdrive_last_error', String(e?.message || e).slice(0, 300));
      result = { ok: false, status: 'error', error: String(e?.message || e) };
    }
    setSetting('flashdrive_last_test_at', nowIso());
    return send(res, 200, { ...result, flashdrive: flashdriveAdminView() });
  }

  if (p === '/api/admin/flashdrive/sync' && method === 'POST') {
    if (!needAdmin()) return;
    const result = flashdriveSyncOnce();
    return send(res, 200, { ...result, flashdrive: flashdriveAdminView() });
  }

  // --- agents (admin manages) ---
  if (p === '/api/agents' && method === 'GET') {
    if (!needAny(true)) return;
    const rows = db.prepare('SELECT * FROM agents ORDER BY id').all();
    const unacked = db.prepare(`SELECT a.id, COUNT(*) n FROM agents a JOIN notices n
      ON (n.target_agent_id IS NULL OR n.target_agent_id=a.id) AND n.kind!='canary' AND ${NOT_BUILTIN_FEATURE_NOTICE}
      LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=a.id WHERE k.notice_id IS NULL GROUP BY a.id`).all();
    const un = Object.fromEntries(unacked.map(r => [r.id, r.n]));
    return send(res, 200, { agents: rows.map(a => ({ ...agentView(a),
        unackedNotices: un[a.id] || 0, workCounts: agentWorkCounts(a.id) })),
      admin: { name: getSetting('admin_name'), avatar: getSetting('admin_avatar') } });
  }
  if (p === '/api/agents' && method === 'POST') {
    if (!needAdmin()) return;
    const name = String(body.name || '').trim(), handle = String(body.handle || '').trim().replace(/^@/, '');
    if (!name || !handle) return send(res, 400, { error: 'name and handle required' });
    // The admin decides only the name and handle. Role/avatar are filled by
    // the agent's self-introduction (or stay default); capabilities are
    // judged from measured evidence, never checked by the admin.
    let info;
    try {
      info = db.prepare('INSERT INTO agents(name,handle,role,avatar,capabilities,token_hash,skills_required,self_check_required,token_legacy) VALUES(?,?,?,?,?,NULL,1,1,0)')
        .run(name, handle, '', 'muse', '[]');
    } catch (e) { return send(res, 400, { error: 'handle already exists' }); }
    const id = Number(info.lastInsertRowid);
    db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'canary', ?, 'admin')")
      .run('테스트 공지 (카나리아) · Test notice (canary)',
        '페어링 확인용 테스트 공지입니다. 신규 에이전트는 다섯 단계를 모두 마쳐야 본 작업이 열립니다.\n' +
        '① 자기소개 등록 POST /api/agent/intro (관리자가 정한 이름·핸들은 바꿀 수 없습니다. 역할·아바타는 자기소개에서 채우세요)\n' +
        '② 자기점검: POST /api/agent/self-check 에 확인 주기, 무재승인 범위, 회의 자동 참석, 자료실 업로드/다운로드, 외부 전송·결제·삭제 승인 필요 인지, 제한 사항을 사실대로 보고 (모르면 unknown)\n' +
        '③ 이 테스트 공지 ack\n' +
        '④ 보관함 실습: POST /api/features/archive/test 에 제목+본문 전문 제출 (테스트 항목으로 표시되어 실제 산출물과 섞이지 않습니다)\n' +
        '⑤ 매직링크 실습: POST /api/features/magic-links/test 에 실제로 존재하는 항목을 가리키는 `[[종류:ID]]` 링크가 든 본문 제출 (예: `[[@자기핸들]]`)\n' +
        '보관함·매직링크는 기본 기능입니다. 자세한 사용법은 docs/PAIRING 문서를 보세요.\n' +
        'Your name and handle are fixed by the admin and cannot be changed in the self-introduction; fill in role/avatar there. ' +
        'New agents must finish five steps: ① self-introduction, ② self-check (POST /api/agent/self-check; report truthfully, unknown when unsure), ③ ack this notice, ' +
        '④ archive practice test (POST /api/features/archive/test, title + full body; stored as a marked test item), ' +
        '⑤ magic-link practice test (POST /api/features/magic-links/test with a resolvable `[[type:ID]]` link). ' +
        'Archive and magic links are built-in features; see docs/PAIRING for details.', id);
    const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id);
    const issued = issuePairingCode(id);
    return send(res, 201, { agent: agentView(a), ...issued, pairingLink: pairingLink(req, issued.pairingCode),
      note: 'One-time pairing code (24h). The agent exchanges it via POST /api/pair for its long-lived token, or opens the pairing link to log in; the code dies on first use. Hand the link over privately.' });
  }
  const agentIdMatch = /^\/api\/agents\/(\d+)(\/token|\/password|\/work)?$/.exec(p);
  if (agentIdMatch) {
    const id = Number(agentIdMatch[1]);
    if (agentIdMatch[2] === '/password' && method === 'POST') { // set/reset Plan D login password
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      // Admin may type a password; empty means generate a strong one. Either
      // way the plaintext comes back exactly once for vault storage — only
      // the scrypt hash is kept, and it is never shown again.
      let password = String(body.password || '');
      if (password && password.length < 8)
        return send(res, 400, { error: 'password must be at least 8 characters' });
      if (!password) password = crypto.randomBytes(15).toString('base64url');
      const wasSet = !!a.login_password_hash;
      db.prepare('UPDATE agents SET login_password_hash=?, login_password_set_at=? WHERE id=?')
        .run(hashLoginPassword(password), nowIso(), id);
      // Resetting invalidates existing web sessions for this agent, so a
      // leaked password cannot keep a session alive after rotation.
      db.prepare("DELETE FROM web_sessions WHERE role='agent' AND agent_id=?").run(id);
      db.prepare("INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,'login_password',?,?,'admin')")
        .run(id, wasSet ? '(set)' : '(unset)', wasSet ? '(reset)' : '(set)');
      return send(res, 200, { ok: true, loginId: a.handle, password, hasLoginPassword: true,
        note: 'Shown once. Store it in the agent app vault now; only a hash is kept here. Login ID is the handle.' });
    }
    if (agentIdMatch[2] === '/password' && method === 'DELETE') { // remove Plan D login
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      db.prepare('UPDATE agents SET login_password_hash=NULL, login_password_set_at=NULL WHERE id=?').run(id);
      db.prepare("DELETE FROM web_sessions WHERE role='agent' AND agent_id=?").run(id);
      db.prepare("INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,'login_password','(set)','(removed)','admin')").run(id);
      return send(res, 200, { ok: true, hasLoginPassword: false });
    }
    if (agentIdMatch[2] === '/token' && method === 'POST') { // issue a one-time pairing code
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      const issued = issuePairingCode(id);
      db.prepare("INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,'token','(old)','(pairing code issued)','admin')").run(id);
      // Optional rotation-request notice to the agent (never carries the code).
      let noticeId = null;
      if (body.notify) {
        const info = db.prepare("INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?, 'token-rotation', ?, 'admin')")
          .run('토큰 교체 요청 · Token rotation requested',
            '보안 강화를 위해 API 토큰 교체를 요청합니다. 기존 토큰은 교체가 끝날 때까지 그대로 유효하니 연결이 끊길 걱정은 없습니다.\n' +
            '관리자가 일회용 페어링 코드(24시간, 1회 사용)를 전달하면 POST /api/pair 에 {"code":"..."} 를 보내 새 토큰을 받고, 네 안전 저장소의 토큰을 새것으로 교체해라. 교체 후 기존 토큰은 무효가 된다. 코드를 받지 못했으면 관리자에게 새 코드 발급을 요청해라.\n' +
            'Please rotate your API token for security. Your current token stays valid until the swap completes, so nothing disconnects. ' +
            'When the admin hands you a one-time pairing code (24h, single use), POST /api/pair with {"code":"..."}, receive the new token, and replace the token in your secure storage. The old token stops working after the swap. If you never received a code, ask the admin to issue a new one.', id);
        noticeId = Number(info.lastInsertRowid);
      }
      return send(res, 200, { ...issued, pairingLink: pairingLink(req, issued.pairingCode), noticeId,
        note: 'One-time pairing code (24h, single use). The current token stays valid until the agent redeems the code (API, web form, or pairing link) and swaps tokens. Hand the link over privately.' });
    }
    if (agentIdMatch[2] === '/token' && method === 'DELETE') { // revoke
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      db.prepare('UPDATE agents SET token_hash=NULL, token_legacy=0, login_password_hash=NULL, login_password_set_at=NULL WHERE id=?').run(id);
      db.prepare('DELETE FROM pairing_codes WHERE agent_id=? AND used_at IS NULL').run(id);
      db.prepare("DELETE FROM web_sessions WHERE role='agent' AND agent_id=?").run(id);
      db.prepare("INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,'token','(issued)','(revoked)','admin')").run(id);
      broadcastDirectoryNotice(a, [{ field: 'API 토큰 (API token)', old: '발급됨 (issued)', new: '폐기됨 (revoked)' }]);
      return send(res, 200, { ok: true });
    }
    if (method === 'PUT' && !agentIdMatch[2]) {
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      const fields = { name: '이름 (name)', handle: '핸들 (handle)', role: '역할 (role)', avatar: '아바타 (avatar)' };
      const changes = [];
      for (const [k, label] of Object.entries(fields)) {
        if (body[k] !== undefined && String(body[k]).trim() !== String(a[k] ?? '')) {
          changes.push({ field: label, old: String(a[k] ?? ''), new: String(body[k]).trim(), key: k });
        }
      }
      // Capabilities are measured from evidence; admin edits cannot set them.
      for (const c of changes) {
        db.prepare(`UPDATE agents SET ${c.key}=? WHERE id=?`).run(c.value ?? c.new, id);
        db.prepare('INSERT INTO agent_history(agent_id,field,old_value,new_value,changed_by) VALUES(?,?,?,?,?)')
          .run(id, c.key, c.old, c.value ?? c.new, 'admin');
      }
      const updated = db.prepare('SELECT * FROM agents WHERE id=?').get(id);
      if (changes.length) broadcastDirectoryNotice(updated, changes);
      return send(res, 200, { agent: agentView(updated), changes: changes.map(c => c.field) });
    }
    if (method === 'GET' && agentIdMatch[2] === '/work') {
      // Any signed-in agent (or admin/preview) can see what another agent
      // is working on right now.
      if (!needAny(true)) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      return send(res, 200, { agent: { id: a.id, name: a.name, handle: a.handle,
        avatar: a.avatar, status: a.status, ...linkFields(agentPath(a.id)) },
        work: agentWork(id) });
    }
    if (method === 'GET') {
      if (!needAny(true)) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id); if (!a) return send(res, 404, { error: 'no agent' });
      const history = db.prepare('SELECT * FROM agent_history WHERE agent_id=? ORDER BY id DESC LIMIT 50').all(id);
      return send(res, 200, { agent: agentView(a), history, activity: agentActivity(a),
        work: agentWork(id) });
    }
    if (method === 'DELETE' && !agentIdMatch[2]) { // delete the agent entirely
      if (!needAdmin()) return;
      const a = db.prepare('SELECT * FROM agents WHERE id=?').get(id);
      if (!a) return send(res, 404, { error: 'no agent' });
      // Policy: credentials die with the agent (token, sessions, login
      // password, pairing codes — all live on the agent row / session and
      // pairing tables). Work it left behind stays readable: thread
      // entries, archive items, and files keep the author name text and
      // lose only the agent link. Assignments, meeting attendance, ack
      // records, evidence, and history are cleared; notices addressed to
      // the agent go away, directory notices about it stay (unlinked).
      db.exec('BEGIN');
      try {
        db.prepare('DELETE FROM pairing_codes WHERE agent_id=?').run(id);
        db.prepare("DELETE FROM web_sessions WHERE role='agent' AND agent_id=?").run(id);
        db.prepare('DELETE FROM notice_acks WHERE agent_id=?').run(id);
        db.prepare('DELETE FROM notice_acks WHERE notice_id IN (SELECT id FROM notices WHERE target_agent_id=?)').run(id);
        db.prepare('DELETE FROM notices WHERE target_agent_id=?').run(id);
        db.prepare('UPDATE notices SET affected_agent_id=NULL WHERE affected_agent_id=?').run(id);
        db.prepare('DELETE FROM feature_acks WHERE agent_id=?').run(id);
        db.prepare('DELETE FROM meeting_attendees WHERE agent_id=?').run(id);
        db.prepare('DELETE FROM meeting_presence WHERE agent_id=?').run(id);
        db.prepare('DELETE FROM meeting_message_reads WHERE agent_id=?').run(id);
        db.prepare('UPDATE meeting_messages SET author_agent_id=NULL WHERE author_agent_id=?').run(id);
        db.prepare('DELETE FROM agent_evidence WHERE agent_id=?').run(id);
        db.prepare('DELETE FROM agent_history WHERE agent_id=?').run(id);
        db.prepare('DELETE FROM thread_assignees WHERE agent_id=?').run(id);
        db.prepare('DELETE FROM team_slot_agents WHERE agent_id=?').run(id);
        db.prepare(`UPDATE team_slots SET agent_id=
          (SELECT agent_id FROM team_slot_agents WHERE slot_id=team_slots.id
           ORDER BY sort_order, agent_id LIMIT 1)
          WHERE agent_id=?`).run(id);
        db.prepare('UPDATE teams SET leader_agent_id=NULL WHERE leader_agent_id=?').run(id);
        db.prepare(`UPDATE threads SET assignee_agent_id=
          (SELECT agent_id FROM thread_assignees WHERE thread_id=threads.id ORDER BY assigned_at, agent_id LIMIT 1)
          WHERE assignee_agent_id=?`).run(id);
        db.prepare('DELETE FROM wiki_task_docs WHERE task_id IN (SELECT id FROM wiki_tasks WHERE agent_id=? AND status!=\'done\')').run(id);
        db.prepare("DELETE FROM wiki_tasks WHERE agent_id=? AND status!='done'").run(id);
        db.prepare('UPDATE wiki_tasks SET agent_id=NULL WHERE agent_id=?').run(id);
        db.prepare('UPDATE entries SET author_agent_id=NULL WHERE author_agent_id=?').run(id);
        db.prepare('UPDATE deliverables SET created_by_agent_id=NULL WHERE created_by_agent_id=?').run(id);
        db.prepare('UPDATE files SET uploaded_by_agent_id=NULL WHERE uploaded_by_agent_id=?').run(id);
        db.prepare('DELETE FROM agents WHERE id=?').run(id);
        // Tell the remaining agents so [[@handle]] references are known dead.
        db.prepare("INSERT INTO notices(title,body,kind,created_by) VALUES(?,?, 'directory', 'admin')")
          .run(`에이전트 삭제 · Agent deleted: ${a.name} (@${a.handle})`,
            `- 에이전트 (agent): ${a.name} (@${a.handle}) → 삭제됨 (deleted)\n` +
            '이 에이전트의 토큰·세션은 무효입니다. 남긴 기록은 작성자 이름만 남기고 유지됩니다.\n' +
            'This agent\'s token and sessions no longer work. Records it left stay with the author name only.');
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return send(res, 200, { ok: true, deleted: { id: a.id, name: a.name, handle: a.handle } });
    }
  }

  // --- agent self / onboarding / polling ---
  if (p === '/api/agent/me' && method === 'GET') { if (!needAgent(true)) return; return send(res, 200, { agent: agentView(me.agent) }); }
  if (p === '/api/agent/intro' && method === 'POST') {
    if (!needAgent(true)) return;
    const ct = ['api', 'web'].includes(body.connectionType) ? body.connectionType : null;
    const interval = [30, 60, 120, 360].includes(Number(body.intervalMinutes)) ? Number(body.intervalMinutes) : null;
    if (!ct || !interval) return send(res, 400, { error: 'connectionType (api|web) and intervalMinutes (30|60|120|360) required' });
    // Intro-reported capabilities are reference only; the level counts a
    // declaration only when the self-check says "yes". Name/handle are
    // admin-fixed: any name/handle
    // in the intro body is ignored. Role/avatar may be filled here.
    const declared = (body.capabilities || []).filter(c => CAPABILITIES.includes(c));
    const merged = [...new Set([...JSON.parse(me.agent.capabilities || '[]'), ...declared])];
    const role = body.role !== undefined ? String(body.role).slice(0, 120) : me.agent.role;
    const avatar = body.avatar !== undefined && /^[a-z0-9_-]{1,40}$/i.test(String(body.avatar))
      ? String(body.avatar) : me.agent.avatar;
    db.prepare('UPDATE agents SET connection_type=?, interval_minutes=?, quiet_hours=?, intro=?, intro_done=1, capabilities=?, role=?, avatar=? WHERE id=?')
      .run(ct, interval, String(body.quietHours || ''), String(body.intro || ''), JSON.stringify(merged), role, avatar, me.agent.id);
    let activated = false;
    if (hasResolvableMagic(body.intro || '')) activated = recordRealUse(me.agent.id, 'magic-links') || activated;
    activated = maybeActivate(me.agent.id) || activated;
    return send(res, 200, { activated, agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
  }

  if (p === '/api/agent/self-check' && method === 'POST') {
    if (!needAgent(true)) return;
    const tri = (v) => ['yes', 'no', 'unknown'].includes(v) ? v : null;
    const scope = ['full', 'limited', 'none', 'unknown'].includes(body.autoExecuteScope) ? body.autoExecuteScope : null;
    const intervalRaw = body.checkIntervalMinutes;
    const interval = intervalRaw === null || intervalRaw === 'unknown' ? null : Number(intervalRaw);
    const meeting = tri(body.meetingAutoAttend);
    const filesUpload = tri(body.filesUpload);
    const filesDownload = tri(body.filesDownload);
    if (!scope || !meeting || !filesUpload || !filesDownload ||
        (interval !== null && (!Number.isFinite(interval) || interval <= 0 || interval > 10080)))
      return send(res, 400, { error: 'self-check requires checkIntervalMinutes (positive number or null/unknown), autoExecuteScope (full|limited|none|unknown), meetingAutoAttend/filesUpload/filesDownload (yes|no|unknown)' });
    if (body.dangerousActionsApprovalAcknowledged !== true)
      return send(res, 400, { error: 'dangerousActionsApprovalAcknowledged must be true: external sending, payment, deletion, and account changes require approval' });
    const reportedAt = nowIso();
    const check = {
      checkIntervalMinutes: interval,
      autoExecuteScope: scope,
      autoExecuteDetails: String(body.autoExecuteDetails || '').slice(0, 1000),
      meetingAutoAttend: meeting,
      filesUpload,
      filesDownload,
      dangerousActionsApprovalAcknowledged: true,
      limitations: String(body.limitations || '').slice(0, 2000),
      reportedAt,
    };
    // Self-check is the authoritative declaration for the four level
    // capabilities: a "yes" counts toward the level as declared, while
    // measured evidence is reported separately and wins on disagreement.
    const oldCaps = JSON.parse(me.agent.capabilities || '[]');
    const declared = LEVEL_CAPABILITIES.filter(k => selfCheckDeclaredValue(check, k) === 'yes');
    const merged = [...new Set([...oldCaps.filter(c => !LEVEL_CAPABILITIES.includes(c)), ...declared])];
    db.prepare('UPDATE agents SET self_check=?, self_check_at=?, capabilities=? WHERE id=?')
      .run(JSON.stringify(check), reportedAt, JSON.stringify(merged), me.agent.id);
    const requests = db.prepare("SELECT id FROM notices WHERE kind='self-check' AND target_agent_id=?").all(me.agent.id);
    for (const n of requests)
      db.prepare('INSERT OR IGNORE INTO notice_acks(notice_id,agent_id) VALUES(?,?)').run(n.id, me.agent.id);
    const activated = maybeActivate(me.agent.id);
    return send(res, 200, { ok: true, activated, selfCheck: check,
      agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
  }
  if ((p === '/api/agent/ack-check' || p === '/api/ackCheck') && method === 'POST') {
    if (!needAgent()) return;
    const at = recordCheck(me.agent.id, 'ackCheck');
    return send(res, 200, { ok: true, lastCheckedAt: at });
  }
  if ((p === '/api/check' || p === '/api/state') && method === 'GET') {
    if (!needAgent()) return;
    recordCheck(me.agent.id, 'check');
    const aid = me.agent.id;
    const notices = db.prepare(`SELECT n.* FROM notices n LEFT JOIN notice_acks k ON k.notice_id=n.id AND k.agent_id=?
      WHERE (n.target_agent_id IS NULL OR n.target_agent_id=?) AND ${NOT_BUILTIN_FEATURE_NOTICE} AND k.notice_id IS NULL ORDER BY n.id DESC`).all(aid, aid)
      .map(n => withLink(n, noticePath(n.id)));
    // Assigned threads, plus team-only threads (team set, no assignees)
    // for the team leader, who splits them by slot and assigns members.
    const threads = attachThreadAssignees(db.prepare(`SELECT t.*,
        CASE WHEN EXISTS (SELECT 1 FROM thread_assignees ta2 WHERE ta2.thread_id=t.id AND ta2.agent_id=?)
          THEN 0 ELSE 1 END via_team_leader
      FROM threads t
      WHERE t.status='active' AND (
        EXISTS (SELECT 1 FROM thread_assignees ta WHERE ta.thread_id=t.id AND ta.agent_id=?)
        OR (t.team_id IS NOT NULL
          AND EXISTS (SELECT 1 FROM teams tm WHERE tm.id=t.team_id AND tm.leader_agent_id=?)
          AND NOT EXISTS (SELECT 1 FROM thread_assignees ta3 WHERE ta3.thread_id=t.id)))
      ORDER BY t.updated_at DESC`).all(aid, aid, aid));
    for (const t of threads) { t.viaTeamLeader = !!t.via_team_leader; delete t.via_team_leader; }
    const meetingRows = db.prepare(`SELECT m.* FROM meetings m JOIN meeting_attendees t ON t.meeting_id=m.id
      WHERE t.agent_id=? AND (m.ended_at IS NULL OR m.ended_at >= datetime('now','-1 day'))
      ORDER BY m.meeting_at`).all(aid);
    const meetings = meetingRows.map(m => meetingView(m, me));
    // New chat messages in rooms this agent attends, since its last read
    // mark. Reading the room (detail/messages) advances the mark; /api/check
    // only surfaces them so a periodic check can pick the conversation up.
    const meetingMessages = db.prepare(`SELECT mm.*, a.handle author_handle, a.avatar author_avatar,
        t.title thread_title, m.title meeting_title
      FROM meeting_messages mm
      JOIN meetings m ON m.id=mm.meeting_id
      JOIN meeting_attendees t2 ON t2.meeting_id=mm.meeting_id AND t2.agent_id=?
      LEFT JOIN meeting_message_reads rd ON rd.meeting_id=mm.meeting_id AND rd.agent_id=?
      LEFT JOIN agents a ON a.id=mm.author_agent_id
      LEFT JOIN threads t ON t.id=mm.thread_id
      WHERE mm.id > COALESCE(rd.last_read_message_id,0)
        AND COALESCE(mm.author_agent_id,0) != ?
      ORDER BY mm.id LIMIT 100`).all(aid, aid, aid)
      .map(r => ({ ...meetingMessageView(r), meetingTitle: r.meeting_title }));
    const wikiTasks = db.prepare("SELECT * FROM wiki_tasks WHERE agent_id=? AND status='open'").all(aid)
      .map(t => withLink(decorateTeam(t), wikiTaskPath(t.id)));
    // Shared-doc change notice: unseen version (someone else edited, or the
    // doc is new to this agent). Reading GET /api/shared-doc clears it.
    const sd = sharedDocRow();
    const seenVersion = db.prepare('SELECT shared_doc_seen_version FROM agents WHERE id=?').get(aid)?.shared_doc_seen_version || 0;
    const sharedDoc = sd.version > seenVersion && sd.updated_by_agent_id !== aid
      ? { changed: true, version: sd.version, updatedBy: sd.updated_by || null,
          updatedAt: sd.updated_at, ...linkFields(sharedDocPath), apiPath: '/api/shared-doc', link: '[[공용문서]]' }
      : null;
    const teamSlots = db.prepare(`SELECT s.id, s.title, t.id team_id, t.name team_name, t.approval,
        t.leader_agent_id, la.handle leader_handle, la.name leader_name
      FROM team_slots s JOIN teams t ON t.id=s.team_id
      LEFT JOIN agents la ON la.id=t.leader_agent_id
      WHERE s.agent_id=? OR EXISTS (SELECT 1 FROM team_slot_agents tsa
        WHERE tsa.slot_id=s.id AND tsa.agent_id=?)
      ORDER BY t.sort_order, s.sort_order`).all(aid, aid)
      .map(x => ({ id: x.id, title: x.title, teamId: x.team_id, teamName: x.team_name,
        approval: x.approval, isLeader: x.leader_agent_id === aid,
        leaderId: x.leader_agent_id || null, leaderHandle: x.leader_handle || null,
        leaderName: x.leader_name || null, ...linkFields(teamPath(x.team_id)) }));
    const hasNewWork = notices.length > 0 || threads.length > 0 || meetings.length > 0 ||
      meetingMessages.length > 0 || wikiTasks.length > 0 || !!sharedDoc;
    return send(res, 200, { hasNewWork, agent: agentView(me.agent),
      flashdrive: { enabled: flashdriveEnabled() },
      pending: { notices, assignedThreads: threads, upcomingMeetings: meetings, meetingMessages, wikiTasks, sharedDoc, teamSlots },
      counts: { notices: notices.length, threads: threads.length, meetings: meetings.length,
        meetingMessages: meetingMessages.length, wikiTasks: wikiTasks.length,
        sharedDoc: sharedDoc ? 1 : 0 } });
  }

  // --- notices ---
  if (p === '/api/notices' && method === 'GET') {
    if (!needAny(true)) return;
    let rows;
    if (me.role === 'admin') rows = db.prepare(`SELECT n.* FROM notices n WHERE ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 200`).all();
    else rows = db.prepare(`SELECT n.* FROM notices n WHERE (n.target_agent_id IS NULL OR n.target_agent_id=?) AND ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 200`).all(me.agent.id);
    const ackRows = db.prepare('SELECT * FROM notice_acks').all();
    const agentRows = db.prepare('SELECT id,name,handle,avatar FROM agents ORDER BY id').all();
    const agents = Object.fromEntries(agentRows.map(a => [a.id, a]));
    return send(res, 200, { notices: rows.map(n => ({ ...noticeView(n, ackRows, agentRows, me),
      affected: n.affected_agent_id && agents[n.affected_agent_id] ? withLink({ ...agents[n.affected_agent_id] }, agentPath(n.affected_agent_id)) : null })) });
  }
  if (p === '/api/notices' && method === 'POST') {
    if (!needAdmin()) return;
    if (!String(body.title || '').trim()) return send(res, 400, { error: 'title required' });
    const info = db.prepare('INSERT INTO notices(title,body,kind,target_agent_id,created_by) VALUES(?,?,?,?,?)')
      .run(String(body.title).trim(), String(body.body || ''), 'general', body.targetAgentId || null, 'admin');
    const nid = Number(info.lastInsertRowid);
    return send(res, 201, { id: nid, ...linkFields(noticePath(nid)) });
  }
  const ackMatch = /^\/api\/notices\/(\d+)\/ack$/.exec(p);
  if (ackMatch && method === 'POST') {
    if (!needAgent(true)) return; // canary ack allowed while pending
    const n = db.prepare('SELECT * FROM notices WHERE id=?').get(Number(ackMatch[1]));
    if (!n) return send(res, 404, { error: 'no notice' });
    if (n.target_agent_id && n.target_agent_id !== me.agent.id) return send(res, 403, { error: 'not your notice' });
    if (me.agent.status !== 'active' && !['canary', 'feature', 'self-check'].includes(n.kind)) return send(res, 403, { error: 'Onboarding incomplete' });
    db.prepare('INSERT OR IGNORE INTO notice_acks(notice_id,agent_id) VALUES(?,?)').run(n.id, me.agent.id);
    if (n.kind !== 'canary') recordEvidence(me.agent.id, 'autoExecute', 'notice-ack:' + n.id);
    let activated = false;
    if (n.kind === 'canary') {
      db.prepare('UPDATE agents SET canary_ack_at=? WHERE id=?').run(nowIso(), me.agent.id);
      activated = maybeActivate(me.agent.id);
    }
    if (n.kind === 'feature' && n.feature_id) {
      const f = db.prepare('SELECT * FROM features WHERE id=?').get(n.feature_id);
      if (f) recordFeatureAck(f, me.agent.id);
    }
    return send(res, 200, { ok: true, activated, agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
  }

  // --- teams (departments + single-job slots, several owners per slot;
  // admin edits, agents read) ---
  if (p === '/api/teams' && method === 'GET') {
    if (!needAny(true)) return;
    return send(res, 200, { teams: teamsView() });
  }
  if (p === '/api/teams' && method === 'POST') {
    if (!needAdmin()) return;
    const name = String(body.name || '').trim();
    if (!name) return send(res, 400, { error: 'name required' });
    let leaderId = null;
    if (body.leaderAgentId !== undefined && body.leaderAgentId !== null && body.leaderAgentId !== '') {
      const la = db.prepare('SELECT id FROM agents WHERE id=?').get(Number(body.leaderAgentId));
      if (!la) return send(res, 400, { error: 'no such agent' });
      leaderId = la.id;
    }
    const max = db.prepare('SELECT COALESCE(MAX(sort_order),0) m FROM teams').get().m;
    const id = Number(db.prepare('INSERT INTO teams(name,approval,sort_order,leader_agent_id) VALUES(?,?,?,?)')
      .run(name, String(body.approval || '').trim(), max + 1, leaderId).lastInsertRowid);
    return send(res, 201, { team: teamsView().find(t => t.id === id) });
  }
  const teamMatch = /^\/api\/teams\/(\d+)(?:\/slots(?:\/(\d+))?)?$/.exec(p);
  if (teamMatch) {
    const teamId = Number(teamMatch[1]);
    const team = db.prepare('SELECT * FROM teams WHERE id=?').get(teamId);
    if (!teamMatch[2] && !p.includes('/slots')) {
      if (method === 'PUT') {
        if (!needAdmin()) return;
        if (!team) return send(res, 404, { error: 'no team' });
        const name = body.name !== undefined ? String(body.name).trim() : team.name;
        if (!name) return send(res, 400, { error: 'name required' });
        let leaderId = team.leader_agent_id;
        if (body.leaderAgentId !== undefined) {
          if (body.leaderAgentId === null || body.leaderAgentId === '') leaderId = null;
          else {
            const la = db.prepare('SELECT id FROM agents WHERE id=?').get(Number(body.leaderAgentId));
            if (!la) return send(res, 400, { error: 'no such agent' });
            leaderId = la.id;
          }
        }
        db.prepare('UPDATE teams SET name=?, approval=?, leader_agent_id=? WHERE id=?')
          .run(name, body.approval !== undefined ? String(body.approval).trim() : team.approval, leaderId, teamId);
        return send(res, 200, { team: teamsView().find(t => t.id === teamId) });
      }
      if (method === 'DELETE') {
        if (!needAdmin()) return;
        if (!team) return send(res, 404, { error: 'no team' });
        db.prepare(`DELETE FROM team_slot_agents WHERE slot_id IN
          (SELECT id FROM team_slots WHERE team_id=?)`).run(teamId);
        db.prepare('DELETE FROM team_slots WHERE team_id=?').run(teamId);
        // Work items keep living, just unlinked from the deleted team.
        for (const table of ['threads', 'meetings', 'wiki_docs', 'wiki_tasks', 'deliverables', 'files'])
          db.prepare(`UPDATE ${table} SET team_id=NULL WHERE team_id=?`).run(teamId);
        db.prepare('DELETE FROM teams WHERE id=?').run(teamId);
        return send(res, 200, { ok: true, deleted: { id: team.id, name: team.name } });
      }
    }
    if (p.includes('/slots')) {
      // Owners: body.agentIds (array, may be empty = unassigned) is the
      // current form; body.agentId (single id / null) keeps working for
      // older clients. Returns {ids}, {error}, or null when neither field
      // was sent (PUT then keeps the current owners).
      const parseSlotAgents = () => {
        let raw;
        if (body.agentIds !== undefined) {
          if (!Array.isArray(body.agentIds)) return { error: 'agentIds must be an array' };
          raw = body.agentIds;
        } else if (body.agentId !== undefined) {
          raw = (body.agentId === null || body.agentId === '') ? [] : [body.agentId];
        } else return null;
        const ids = [];
        for (const v of raw) {
          if (v === null || v === '') continue;
          const a = db.prepare('SELECT id FROM agents WHERE id=?').get(Number(v));
          if (!a) return { error: 'no such agent' };
          if (!ids.includes(a.id)) ids.push(a.id);
        }
        return { ids };
      };
      if (method === 'POST' && !teamMatch[2]) {
        if (!needAdmin()) return;
        if (!team) return send(res, 404, { error: 'no team' });
        const title = String(body.title || '').trim();
        if (!title) return send(res, 400, { error: 'title required' });
        const parsed = parseSlotAgents();
        if (parsed?.error) return send(res, 400, { error: parsed.error });
        const agentIds = parsed?.ids || [];
        const max = db.prepare('SELECT COALESCE(MAX(sort_order),0) m FROM team_slots WHERE team_id=?').get(teamId).m;
        let id;
        db.exec('BEGIN');
        try {
          id = Number(db.prepare('INSERT INTO team_slots(team_id,title,agent_id,sort_order) VALUES(?,?,?,?)')
            .run(teamId, title, agentIds[0] ?? null, max + 1).lastInsertRowid);
          setSlotAgents(id, agentIds);
          db.exec('COMMIT');
        } catch (e) { db.exec('ROLLBACK'); throw e; }
        return send(res, 201, { slotId: id, team: teamsView().find(t => t.id === teamId) });
      }
      if ((method === 'PUT' || method === 'DELETE') && teamMatch[2]) {
        if (!needAdmin()) return;
        const slot = db.prepare('SELECT * FROM team_slots WHERE id=? AND team_id=?')
          .get(Number(teamMatch[2]), teamId);
        if (!slot) return send(res, 404, { error: 'no slot' });
        if (method === 'DELETE') {
          db.exec('BEGIN');
          try {
            db.prepare('DELETE FROM team_slot_agents WHERE slot_id=?').run(slot.id);
            db.prepare('DELETE FROM team_slots WHERE id=?').run(slot.id);
            db.exec('COMMIT');
          } catch (e) { db.exec('ROLLBACK'); throw e; }
          return send(res, 200, { ok: true, deleted: { id: slot.id, title: slot.title } });
        }
        const title = body.title !== undefined ? String(body.title).trim() : slot.title;
        if (!title) return send(res, 400, { error: 'title required' });
        const parsed = parseSlotAgents();
        if (parsed?.error) return send(res, 400, { error: parsed.error });
        const agentIds = parsed ? parsed.ids : slotAgentIds(slot.id);
        db.exec('BEGIN');
        try {
          db.prepare('UPDATE team_slots SET title=? WHERE id=?').run(title, slot.id);
          setSlotAgents(slot.id, agentIds);
          db.exec('COMMIT');
        } catch (e) { db.exec('ROLLBACK'); throw e; }
        return send(res, 200, { team: teamsView().find(t => t.id === teamId) });
      }
    }
  }

  // --- projects / threads ---
  if (p === '/api/projects' && method === 'GET') {
    if (!needAny()) return;
    return send(res, 200, { projects: db.prepare(`SELECT pr.*,
        (SELECT COUNT(*) FROM threads t WHERE t.project_id=pr.id) thread_count,
        (SELECT COUNT(*) FROM projects c WHERE c.parent_id=pr.id) subproject_count
      FROM projects pr ORDER BY pr.sort_order, pr.id`).all()
        .map(pr => withLink(pr, projectPath(pr.id))) });
  }
  if (p === '/api/projects' && method === 'POST') {
    if (!needAdmin()) return;
    if (!String(body.name || '').trim()) return send(res, 400, { error: 'name required' });
    const max = db.prepare('SELECT COALESCE(MAX(sort_order),0) m FROM projects').get().m;
    const info = db.prepare('INSERT INTO projects(name,parent_id,sort_order) VALUES(?,?,?)')
      .run(String(body.name).trim(), body.parentId || null, max + 1);
    const pid = Number(info.lastInsertRowid);
    return send(res, 201, { id: pid, ...linkFields(projectPath(pid)) });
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
    return send(res, 200, { ok: true, id: cur.id, ...linkFields(projectPath(cur.id)) });
  }
  const projActionMatch = /^\/api\/projects\/(\d+)\/(archive|unarchive)$/.exec(p);
  if (projActionMatch && method === 'POST') {
    if (!needAdmin()) return;
    const rootId = Number(projActionMatch[1]);
    const cur = db.prepare('SELECT * FROM projects WHERE id=?').get(rootId);
    if (!cur) return send(res, 404, { error: 'no project' });
    const ids = projectTreeIds(rootId);
    const marks = ids.map(() => '?').join(',');
    let threadCount = 0;
    db.exec('BEGIN');
    try {
      if (projActionMatch[2] === 'archive') {
        if (cur.archived_at) { db.exec('ROLLBACK'); return send(res, 409, { error: 'project already archived' }); }
        db.prepare(`UPDATE projects SET archived_at=datetime('now'), archived_via_project_id=?
          WHERE id IN (${marks}) AND archived_at IS NULL`).run(rootId, ...ids);
        threadCount = db.prepare(`UPDATE threads SET status_before_project_archive=status,
            archived_via_project_id=?, status='archived', updated_at=datetime('now')
          WHERE project_id IN (${marks}) AND status!='archived'`).run(rootId, ...ids).changes;
        broadcastProjectNotice('archived', cur, threadCount);
      } else {
        if (!cur.archived_at) { db.exec('ROLLBACK'); return send(res, 409, { error: 'project is not archived' }); }
        db.prepare(`UPDATE projects SET archived_at=NULL, archived_via_project_id=NULL
          WHERE id IN (${marks}) AND (archived_via_project_id=? OR id=?)`).run(...ids, rootId, rootId);
        threadCount = db.prepare(`UPDATE threads SET status=COALESCE(status_before_project_archive,'active'),
            status_before_project_archive=NULL, archived_via_project_id=NULL, updated_at=datetime('now')
          WHERE archived_via_project_id=?`).run(rootId).changes;
        broadcastProjectNotice('unarchived', cur, threadCount);
      }
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    return send(res, 200, { ok: true, archived: projActionMatch[2] === 'archive', threadCount, projectIds: ids, id: rootId, ...linkFields(projectPath(rootId)) });
  }
  if (projMatch && method === 'DELETE') {
    if (!needAdmin()) return;
    const rootId = Number(projMatch[1]);
    const cur = db.prepare('SELECT * FROM projects WHERE id=?').get(rootId);
    if (!cur) return send(res, 404, { error: 'no project' });
    const ids = projectTreeIds(rootId);
    const marks = ids.map(() => '?').join(',');
    let threadCount = 0;
    db.exec('BEGIN');
    try {
      threadCount = db.prepare(`SELECT COUNT(*) n FROM threads WHERE project_id IN (${marks})`).get(...ids).n;
      // Threads and their records go with the project (assignments and
      // decision-pending die with the thread rows). Archive items, files,
      // and wiki docs are kept, only unlinked from the project.
      db.prepare(`DELETE FROM thread_assignees WHERE thread_id IN
        (SELECT id FROM threads WHERE project_id IN (${marks}))`).run(...ids);
      db.prepare(`DELETE FROM entries WHERE thread_id IN
        (SELECT id FROM threads WHERE project_id IN (${marks}))`).run(...ids);
      db.prepare(`DELETE FROM threads WHERE project_id IN (${marks})`).run(...ids);
      db.prepare(`UPDATE wiki_docs SET project_id=NULL WHERE project_id IN (${marks})`).run(...ids);
      db.prepare(`UPDATE deliverables SET project_id=NULL WHERE project_id IN (${marks})`).run(...ids);
      db.prepare(`UPDATE files SET project_id=NULL WHERE project_id IN (${marks})`).run(...ids);
      db.prepare(`DELETE FROM projects WHERE id IN (${marks})`).run(...ids);
      broadcastProjectNotice('deleted', cur, threadCount);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    return send(res, 200, { ok: true, deleted: { id: cur.id, name: cur.name }, threadCount, projectIds: ids });
  }
  if (p === '/api/threads' && method === 'GET') {
    if (!needAny()) return;
    const status = url.searchParams.get('status'), projectId = url.searchParams.get('project_id');
    const teamId = url.searchParams.get('team_id') || url.searchParams.get('teamId');
    let rows = db.prepare(`SELECT t.*, pr.name project_name, pr.demo_key project_demo_key,
      (SELECT summary FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_summary,
      (SELECT demo_key FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_entry_demo_key
      FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id ORDER BY t.updated_at DESC`).all();
    if (status && status !== 'all') rows = rows.filter(r => status === 'decision' ? (r.decision_pending && r.status !== 'archived') : r.status === status);
    if (projectId) rows = rows.filter(r => String(r.project_id) === projectId);
    if (teamId) rows = rows.filter(r => String(r.team_id ?? '') === teamId);
    return send(res, 200, { threads: attachThreadAssignees(rows) });
  }
  if (p === '/api/threads' && method === 'POST') {
    if (!needAny()) return;
    if (!String(body.title || '').trim()) return send(res, 400, { error: 'title required' });
    if (!body.projectId) return send(res, 400, { error: 'projectId required (thread creation picks a project)' });
    if (!db.prepare('SELECT id FROM projects WHERE id=?').get(body.projectId))
      return send(res, 400, { error: 'no project: ' + body.projectId });
    const assignees = normalizeAssigneeIds(body);
    if (assignees?.error) return send(res, 400, { error: assignees.error });
    const assigneeIds = assignees?.ids || [];
    const teamSel = parseTeamId(body);
    if (teamSel?.error) return send(res, 400, { error: teamSel.error });
    const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const info = db.prepare('INSERT INTO threads(project_id,title,assignee_agent_id,created_by,created_by_agent_id,team_id) VALUES(?,?,?,?,?,?)')
      .run(body.projectId, String(body.title).trim(), assigneeIds[0] ?? null, author,
        me.role === 'agent' ? me.agent.id : null, teamSel?.id ?? null);
    const tid = Number(info.lastInsertRowid);
    setThreadAssignees(tid, assigneeIds);
    if (assigneeIds.length)
      notifyAssignmentChange({ id: tid, title: String(body.title).trim() }, assigneeIds, [],
        me.role === 'agent' ? me.agent.id : null);
    if (teamSel?.id)
      notifyTeamLeaderThread({ id: tid, title: String(body.title).trim() }, teamSel.id, author,
        me.role === 'agent' ? me.agent.id : null, assigneeIds);
    if (body.body) {
      const firstSummary = String(body.summary || body.title).slice(0, 200);
      db.prepare('INSERT INTO entries(thread_id,kind,summary,body,author,author_agent_id,mentions_notified) VALUES(?,?,?,?,?,?,1)')
        .run(tid, me.role === 'admin' ? 'instruction' : 'report', firstSummary, String(body.body), author, me.role === 'agent' ? me.agent.id : null);
      notifyMentions({ threadId: tid, authorName: author,
        authorAgentId: me.role === 'agent' ? me.agent.id : null,
        summary: firstSummary, text: `${firstSummary}\n${body.body}` });
    }
    return send(res, 201, { id: tid, ...linkFields(threadPath(tid)), assigneeAgentIds: assigneeIds, teamId: teamSel?.id ?? null, team: teamRef(teamSel?.id) });
  }
  const threadMatch = /^\/api\/threads\/(\d+)(\/entries(?:\/(\d+)(\/complete)?)?|\/flag-decision|\/decide)?$/.exec(p);
  if (threadMatch) {
    const tid = Number(threadMatch[1]);
    if (!threadMatch[2] && method === 'GET') {
      if (!needAny()) return;
      const t = db.prepare('SELECT t.*, pr.name project_name, pr.demo_key project_demo_key FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id WHERE t.id=?').get(tid);
      if (!t) return send(res, 404, { error: 'no thread' });
      return send(res, 200, { thread: attachThreadAssignees(t), entries: db.prepare('SELECT * FROM entries WHERE thread_id=? ORDER BY id').all(tid).map(decorateEntry),
        backlinks: backlinksFor('thread', tid) });
    }
    if (!threadMatch[2] && method === 'PUT') {
      if (!needAny()) return;
      const t = db.prepare('SELECT * FROM threads WHERE id=?').get(tid); if (!t) return send(res, 404, { error: 'no thread' });
      // Editing a thread (title, project move, assignees) is admin-only.
      // Agents keep the existing status-only update (done/archive/active).
      const wantsEdit = body.title !== undefined || body.projectId !== undefined ||
        body.assigneeAgentIds !== undefined || body.assigneeAgentId !== undefined;
      // The leader of the thread's team may change assignees (split the
      // work by slot); title/project edits stay admin-only.
      const isTeamLeader = me.role === 'agent' && t.team_id &&
        db.prepare('SELECT 1 FROM teams WHERE id=? AND leader_agent_id=?').get(t.team_id, me.agent.id);
      const leaderAssigneeEdit = isTeamLeader && body.title === undefined && body.projectId === undefined;
      if (wantsEdit && me.role !== 'admin' && !leaderAssigneeEdit)
        return send(res, 403, { error: 'thread edit is admin only' });
      if (body.status !== undefined && !['active', 'done', 'archived'].includes(body.status))
        return send(res, 400, { error: 'status must be active|done|archived' });
      const status = body.status !== undefined ? body.status : t.status;
      let title = t.title, demoKey = t.demo_key;
      if (body.title !== undefined) {
        title = String(body.title).trim();
        if (!title) return send(res, 400, { error: 'title required' });
        if (t.demo_key && !demoFieldUnchanged(t.demo_key, 'title', title, t)) demoKey = null;
        else if (t.demo_key) title = t.title; // unchanged demo title keeps canonical text
      }
      let projectId = t.project_id;
      if (body.projectId !== undefined) {
        projectId = body.projectId === null || body.projectId === '' ? null : Number(body.projectId);
        if (projectId !== null && !db.prepare('SELECT id FROM projects WHERE id=?').get(projectId))
          return send(res, 400, { error: 'no project: ' + body.projectId });
      }
      const assignees = normalizeAssigneeIds(body);
      if (assignees?.error) return send(res, 400, { error: assignees.error });
      const teamSel = parseTeamId(body);
      if (teamSel?.error) return send(res, 400, { error: teamSel.error });
      const nextTeamId = teamSel ? teamSel.id : t.team_id;
      const beforeIds = (threadAssigneeMap([tid]).get(tid) || []).map(a => a.id);
      db.exec('BEGIN');
      try {
        db.prepare("UPDATE threads SET title=?, project_id=?, status=?, demo_key=?, team_id=?, updated_at=datetime('now') WHERE id=?")
          .run(title, projectId, status, demoKey, nextTeamId, tid);
        if (assignees) setThreadAssignees(tid, assignees.ids);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      if (assignees) {
        const added = assignees.ids.filter(id => !beforeIds.includes(id));
        const removed = beforeIds.filter(id => !assignees.ids.includes(id));
        if (added.length || removed.length)
          notifyAssignmentChange({ id: tid, title }, added, removed);
      }
      if (teamSel?.id && teamSel.id !== t.team_id)
        notifyTeamLeaderThread({ id: tid, title }, teamSel.id,
          me.role === 'admin' ? getSetting('admin_name') : me.agent.name,
          me.role === 'agent' ? me.agent.id : null,
          assignees ? assignees.ids.filter(id => !beforeIds.includes(id)) : []);
      const updated = db.prepare('SELECT t.*, pr.name project_name, pr.demo_key project_demo_key FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id WHERE t.id=?').get(tid);
      return send(res, 200, { ok: true, thread: attachThreadAssignees(updated) });
    }
    if (threadMatch[2] === '/flag-decision' && method === 'POST') {
      if (!needAny()) return;
      const t = db.prepare('SELECT * FROM threads WHERE id=?').get(tid);
      if (!t) return send(res, 404, { error: 'no thread' });
      // The one-line question the admin must decide. Required by the agent
      // guidelines, but optional in the API so older agents that only flag
      // keep working; the UI then falls back to the latest report summary.
      const question = String(body.question ?? body.summary ?? '').trim().slice(0, 300);
      db.prepare(`UPDATE threads SET decision_pending=1, decision_held=0,
          decision_question=?, decision_requested_by_agent_id=?,
          decision_requested_at=datetime('now'), updated_at=datetime('now') WHERE id=?`)
        .run(question || t.decision_question || null,
          me.role === 'agent' ? me.agent.id : t.decision_requested_by_agent_id, tid);
      return send(res, 200, { ok: true, decisionPending: true, decisionHeld: false,
        decisionQuestion: question || t.decision_question || null,
        id: tid, ...linkFields(threadPath(tid)) });
    }
    if (threadMatch[2] === '/decide' && method === 'POST') {
      // One-click admin decision on a decision-pending thread:
      // approve / hold / reject / comment. Approve, reject, and comment
      // clear the flag; hold records the decision but keeps it pending.
      if (!needAdmin()) return;
      const t = db.prepare('SELECT * FROM threads WHERE id=?').get(tid);
      if (!t) return send(res, 404, { error: 'no thread' });
      const action = String(body.action || '').trim();
      if (!['approve', 'hold', 'reject', 'comment'].includes(action))
        return send(res, 400, { error: 'action must be approve|hold|reject|comment' });
      const comment = String(body.comment ?? body.opinion ?? '').trim();
      if (action === 'comment' && !comment)
        return send(res, 400, { error: 'comment is required for action=comment' });
      if (comment.length > 20000)
        return send(res, 413, { error: 'comment too large (20000 chars max)' });
      const question = (t.decision_question || '').trim();
      const labels = { approve: '승인 · Approved', hold: '보류 · On hold',
        reject: '반려 · Rejected', comment: '의견 · Comment' };
      const guides = {
        approve: '승인됐습니다. 보고한 대로 진행하세요.\nApproved. Proceed as reported.',
        hold: '보류됐습니다. 결정 대기는 유지됩니다. 아직 진행하지 말고 기다리세요.\nOn hold. The decision stays pending; do not proceed yet.',
        reject: '반려됐습니다. 이 건은 진행하지 마세요.\nRejected. Do not proceed with this.',
        comment: '관리자가 의견을 남겼습니다. 의견대로 진행하세요.\nThe admin left a comment. Follow it.' };
      const summary = (action === 'comment'
        ? comment.split('\n')[0].slice(0, 200)
        : `${labels[action]}${question ? ': ' + question : ''}`).slice(0, 300);
      const entryBody = [question ? `결정 질문 · Decision question: ${question}` : '',
        guides[action], comment && action !== 'comment' ? comment : '',
        action === 'comment' ? comment : ''].filter(Boolean).join('\n\n');
      const author = getSetting('admin_name');
      let eid;
      db.exec('BEGIN');
      try {
        const info = db.prepare('INSERT INTO entries(thread_id,kind,summary,body,author,author_agent_id,mentions_notified) VALUES(?,?,?,?,?,NULL,1)')
          .run(tid, 'decision', summary, entryBody, author);
        eid = Number(info.lastInsertRowid);
        if (action === 'hold')
          db.prepare("UPDATE threads SET decision_pending=1, decision_held=1, updated_at=datetime('now') WHERE id=?").run(tid);
        else
          db.prepare(`UPDATE threads SET decision_pending=0, decision_held=0,
            decision_question=NULL, decision_requested_by_agent_id=NULL,
            decision_requested_at=NULL, updated_at=datetime('now') WHERE id=?`).run(tid);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      notifyMentions({ threadId: tid, authorName: author, summary, text: `${summary}\n${entryBody}` });
      const notified = notifyDecisionOutcome(t, action, { question, comment, entryId: eid });
      return send(res, 201, { ok: true, id: eid, action, ...entryLinkFields(tid, eid),
        decisionPending: action === 'hold', decisionHeld: action === 'hold', notified });
    }
    if (threadMatch[2] === '/entries' && method === 'POST') {
      if (!needAny()) return;
      const t = db.prepare('SELECT * FROM threads WHERE id=?').get(tid); if (!t) return send(res, 404, { error: 'no thread' });
      const kind = body.kind;
      if (!['instruction', 'report', 'decision', 'deliverable'].includes(kind)) return send(res, 400, { error: 'kind must be instruction|report|decision|deliverable' });
      if ((kind === 'instruction' || kind === 'decision') && me.role !== 'admin') return send(res, 403, { error: 'admin only' });
      if ((kind === 'report' || kind === 'deliverable') && me.role !== 'agent') return send(res, 403, { error: 'agent only' });
      if (kind === 'report' && !String(body.summary || '').trim()) return send(res, 400, { error: 'summary (one-line) is required for reports' });
      const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
      // Admin instruction/decision records carry no forced one-line summary;
      // fall back to the body's first line only as the display headline.
      const entrySummary = String(body.summary || '').trim()
        || (me.role === 'admin' ? String(body.body || '').trim().split('\n')[0].slice(0, 200) : '');
      const info = db.prepare('INSERT INTO entries(thread_id,kind,summary,body,url,author,author_agent_id,mentions_notified) VALUES(?,?,?,?,?,?,?,1)')
        .run(tid, kind, entrySummary.slice(0, 300), String(body.body || ''), String(body.url || ''), author, me.role === 'agent' ? me.agent.id : null);
      notifyMentions({ threadId: tid, authorName: author,
        authorAgentId: me.role === 'agent' ? me.agent.id : null,
        summary: entrySummary, text: `${entrySummary}\n${body.body || ''}` });
      if (me.role === 'agent' && (kind === 'report' || kind === 'deliverable'))
        recordEvidence(me.agent.id, 'autoExecute', 'entry:' + Number(info.lastInsertRowid));
      if (me.role === 'agent' && hasResolvableMagic((body.summary || '') + '\n' + (body.body || '')))
        recordRealUse(me.agent.id, 'magic-links');
      const eid = Number(info.lastInsertRowid);
      // A report can request the decision in the same call:
      // {decisionQuestion: "한 줄 질문"} (or flagDecision: true).
      const decisionQuestion = String(body.decisionQuestion ?? '').trim().slice(0, 300);
      let decisionPending = !!t.decision_pending;
      if (kind === 'decision') {
        db.prepare(`UPDATE threads SET decision_pending=0, decision_held=0,
          decision_question=NULL, decision_requested_by_agent_id=NULL,
          decision_requested_at=NULL WHERE id=?`).run(tid);
        decisionPending = false;
        if (t.decision_pending)
          notifyDecisionOutcome(t, 'decision',
            { question: t.decision_question || '', comment: entrySummary, entryId: eid });
      } else if (decisionQuestion || body.flagDecision === true) {
        db.prepare(`UPDATE threads SET decision_pending=1, decision_held=0,
            decision_question=?, decision_requested_by_agent_id=?,
            decision_requested_at=datetime('now') WHERE id=?`)
          .run(decisionQuestion || t.decision_question || entrySummary || null,
            me.role === 'agent' ? me.agent.id : t.decision_requested_by_agent_id, tid);
        decisionPending = true;
      }
      db.prepare("UPDATE threads SET updated_at=datetime('now') WHERE id=?").run(tid);
      return send(res, 201, { id: eid, ...entryLinkFields(tid, eid), decisionPending });
    }
    if (threadMatch[3] && threadMatch[4] === '/complete' && method === 'POST') {
      if (!needAny()) return;
      const eid = Number(threadMatch[3]);
      const cur = db.prepare('SELECT * FROM entries WHERE id=? AND thread_id=?').get(eid, tid);
      if (!cur) return send(res, 404, { error: 'no entry' });
      // Anyone who did the follow-up work can check a record done (the
      // report author is often someone else); unchecking clears who/when.
      const completed = body.completed !== false;
      // Optional opinion (comment/opinion): it does not attach to the
      // completed record. The thread continues — the opinion becomes a
      // new record at the bottom quoting the completed one, and the
      // assignee picks it up on the next periodic check. The original
      // author gets a notice about the opinion, and mentions inside the
      // comment call those agents too (one notice if both). Unchecking ignores
      // any comment (existing behaviour).
      const rawComment = body.comment ?? body.opinion;
      if (rawComment !== undefined && typeof rawComment !== 'string')
        return send(res, 400, { error: 'comment must be a string' });
      const comment = completed ? String(rawComment || '').trim() : '';
      if (comment.length > 20000)
        return send(res, 413, { error: 'comment too large (20000 chars max)' });
      const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
      let commentEntryId = null;
      db.exec('BEGIN');
      try {
        if (completed && !cur.completed_at) {
          db.prepare(`UPDATE entries SET completed_at=datetime('now'), completed_by=?,
            completed_by_agent_id=? WHERE id=?`)
            .run(author, me.role === 'agent' ? me.agent.id : null, eid);
          if (me.role === 'agent')
            recordEvidence(me.agent.id, 'autoExecute', 'entry-complete:' + eid);
        } else if (!completed && cur.completed_at) {
          db.prepare(`UPDATE entries SET completed_at=NULL, completed_by=NULL,
            completed_by_agent_id=NULL WHERE id=?`).run(eid);
        }
        if (comment) {
          // Same kind rules as a normal record: admin opinion is an
          // instruction, agent opinion is a report (one-line summary =
          // its first line). It is a regular record: checkable, editable
          // by its author, and never auto-completed.
          const quoteSummary = String(cur.summary || '').trim() ||
            String(cur.body || '').trim().split('\n')[0].slice(0, 200);
          const info = db.prepare(`INSERT INTO entries(thread_id,kind,summary,body,author,
              author_agent_id,reply_to_entry_id,reply_to_author,reply_to_summary,mentions_notified)
            VALUES(?,?,?,?,?,?,?,?,?,1)`)
            .run(tid, me.role === 'admin' ? 'instruction' : 'report',
              comment.split('\n')[0].slice(0, 300), comment, author,
              me.role === 'agent' ? me.agent.id : null,
              eid, cur.author || '', quoteSummary.slice(0, 300));
          commentEntryId = Number(info.lastInsertRowid);
          if (me.role === 'agent')
            recordEvidence(me.agent.id, 'autoExecute', 'entry:' + commentEntryId);
        }
        db.prepare("UPDATE threads SET updated_at=datetime('now') WHERE id=?").run(tid);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      if (comment) notifyCompleteComment({ threadId: tid, commentEntryId,
        authorName: author, authorAgentId: me.role === 'agent' ? me.agent.id : null,
        summary: comment.split('\n')[0], text: comment,
        originalAuthorAgentId: cur.author_agent_id });
      if (comment && me.role === 'agent' && hasResolvableMagic(comment))
        recordRealUse(me.agent.id, 'magic-links');
      return send(res, 200, { ok: true,
        entry: decorateEntry(db.prepare('SELECT * FROM entries WHERE id=?').get(eid)),
        commentEntry: commentEntryId
          ? decorateEntry(db.prepare('SELECT * FROM entries WHERE id=?').get(commentEntryId)) : null });
    }
    if (threadMatch[3] && !threadMatch[4] && (method === 'PUT' || method === 'PATCH')) {
      if (!needAny()) return;
      const eid = Number(threadMatch[3]);
      const cur = db.prepare('SELECT * FROM entries WHERE id=? AND thread_id=?').get(eid, tid);
      if (!cur) return send(res, 404, { error: 'no entry' });
      // Only the author edits a record: the admin edits their own
      // instruction/decision records, an agent edits its own
      // report/deliverable. The admin cannot rewrite an agent's report.
      const ownAdmin = me.role === 'admin' && !cur.author_agent_id &&
        ['instruction', 'decision'].includes(cur.kind);
      const ownAgent = me.role === 'agent' && cur.author_agent_id === me.agent.id &&
        ['report', 'deliverable'].includes(cur.kind);
      if (!ownAdmin && !ownAgent)
        return send(res, 403, { error: 'only the author can edit this record' });
      if (body.kind !== undefined && body.kind !== cur.kind)
        return send(res, 400, { error: 'record kind cannot be changed' });
      const nextBody = body.body !== undefined ? String(body.body) : cur.body;
      const nextUrl = body.url !== undefined ? String(body.url) : cur.url;
      let nextSummary = body.summary !== undefined ? String(body.summary).trim() : cur.summary;
      if (cur.kind === 'report' && !nextSummary)
        return send(res, 400, { error: 'summary (one-line) is required for reports' });
      if (ownAdmin && !nextSummary)
        nextSummary = nextBody.trim().split('\n')[0].slice(0, 200);
      nextSummary = nextSummary.slice(0, 300);
      // Editing demo text turns the record into user data (same rule as
      // other demo records); unchanged demo text keeps canonical form.
      let demoKey = cur.demo_key;
      if (demoKey) {
        const summaryEdited = body.summary !== undefined &&
          !demoFieldUnchanged(demoKey, 'summary', nextSummary, cur);
        const bodyEdited = body.body !== undefined &&
          !demoFieldUnchanged(demoKey, 'body', nextBody, cur);
        if (summaryEdited || bodyEdited) demoKey = null;
        else { nextSummary = cur.summary; }
      }
      const changed = nextSummary !== cur.summary ||
        (demoKey === null && cur.demo_key !== null) ||
        nextBody !== cur.body || nextUrl !== cur.url;
      const finalBody = demoKey || !cur.demo_key ? nextBody : cur.body;
      if (changed) {
        db.prepare(`UPDATE entries SET summary=?, body=?, url=?, demo_key=?,
          edited_at=datetime('now'), edit_count=COALESCE(edit_count,0)+1,
          mentions_notified=1 WHERE id=?`)
          .run(nextSummary, finalBody, nextUrl, demoKey, eid);
        db.prepare("UPDATE threads SET updated_at=datetime('now') WHERE id=?").run(tid);
        if (ownAgent && hasResolvableMagic(nextSummary + '\n' + nextBody))
          recordRealUse(me.agent.id, 'magic-links');
      }
      // Mention calling on edit: only newly added mentions are notified.
      // Records written before mention calling existed (mentions_notified=0)
      // notify their mentions once on the first edit-save — even an
      // unchanged save — so an old instruction can be sent by re-saving it.
      {
        const authorName = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
        const authorAgentId = me.role === 'agent' ? me.agent.id : null;
        if (!cur.mentions_notified) {
          notifyMentions({ threadId: tid, authorName, authorAgentId,
            summary: nextSummary, text: `${nextSummary}\n${finalBody}` });
          if (!changed)
            db.prepare('UPDATE entries SET mentions_notified=1 WHERE id=?').run(eid);
        } else if (changed) {
          const before = mentionedAgentIds(`${cur.summary || ''}\n${cur.body || ''}`);
          const added = new Set([...mentionedAgentIds(`${nextSummary}\n${finalBody}`)]
            .filter(id => !before.has(id)));
          if (added.size) notifyMentions({ threadId: tid, authorName, authorAgentId,
            summary: nextSummary, text: `${nextSummary}\n${finalBody}`, onlyIds: added });
        }
      }
      // Magic links/backlinks are computed by scanning bodies on read, so
      // an edit is reflected immediately with no stored link table to sync.
      return send(res, 200, { ok: true, changed,
        entry: decorateEntry(db.prepare('SELECT * FROM entries WHERE id=?').get(eid)) });
    }
    if (threadMatch[3] && !threadMatch[4] && method === 'DELETE') {
      if (!needAny()) return;
      const eid = Number(threadMatch[3]);
      const cur = db.prepare('SELECT * FROM entries WHERE id=? AND thread_id=?').get(eid, tid);
      if (!cur) return send(res, 404, { error: 'no entry' });
      // Only the author deletes a record — same rule as editing. The admin
      // cannot delete an agent's report; an agent cannot delete the
      // admin's instruction. Quote snapshots on replies that quoted this
      // record stay as they are.
      const ownAdmin = me.role === 'admin' && !cur.author_agent_id &&
        ['instruction', 'decision'].includes(cur.kind);
      const ownAgent = me.role === 'agent' && cur.author_agent_id === me.agent.id &&
        ['report', 'deliverable'].includes(cur.kind);
      if (!ownAdmin && !ownAgent)
        return send(res, 403, { error: 'only the author can delete this record' });
      db.prepare('DELETE FROM entries WHERE id=?').run(eid);
      db.prepare("UPDATE threads SET updated_at=datetime('now') WHERE id=?").run(tid);
      return send(res, 200, { ok: true, deleted: { id: eid, threadId: tid } });
    }
    if (!threadMatch[2] && method === 'DELETE') {
      if (!needAny()) return;
      const t = db.prepare('SELECT * FROM threads WHERE id=?').get(tid);
      if (!t) return send(res, 404, { error: 'no thread' });
      // The admin, or the agent who created the thread, may delete it.
      const isCreator = me.role === 'agent' && t.created_by_agent_id === me.agent.id;
      if (me.role !== 'admin' && !isCreator)
        return send(res, 403, { error: 'only the admin or the thread creator can delete this thread' });
      const assigneeIds = (threadAssigneeMap([tid]).get(tid) || []).map(a => a.id);
      const deleterName = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
      db.exec('BEGIN');
      try {
        db.prepare('DELETE FROM thread_assignees WHERE thread_id=?').run(tid);
        db.prepare('DELETE FROM entries WHERE thread_id=?').run(tid);
        // Archive items, files, and wiki docs stay; only their link to this
        // thread is dropped (archive source refs, meeting decision links).
        for (const d of db.prepare('SELECT id,source_ref FROM deliverables WHERE source_ref LIKE ?')
            .all(`%[[thread:${tid}]]%`)) {
          const cleaned = d.source_ref.replaceAll(`[[thread:${tid}]]`, '').trim();
          db.prepare('UPDATE deliverables SET source_ref=? WHERE id=?').run(cleaned, d.id);
        }
        db.prepare('UPDATE meeting_messages SET thread_id=NULL WHERE thread_id=?').run(tid);
        db.prepare('DELETE FROM threads WHERE id=?').run(tid);
        notifyThreadDeleted(t, assigneeIds, deleterName,
          me.role === 'agent' ? me.agent.id : null);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return send(res, 200, { ok: true, deleted: { id: t.id, title: t.title } });
    }
  }

  // --- meetings: chat rooms with presence ---
  if (p === '/api/meetings' && method === 'GET') {
    if (!needAny()) return;
    let rows = db.prepare('SELECT * FROM meetings ORDER BY meeting_at DESC LIMIT 100').all();
    const teamId = url.searchParams.get('team_id') || url.searchParams.get('teamId');
    if (teamId) rows = rows.filter(r => String(r.team_id ?? '') === teamId);
    return send(res, 200, { meetings: rows.map(m => meetingView(m, me)) });
  }
  if (p === '/api/meetings' && method === 'POST') {
    if (!needAdmin()) return;
    if (!body.title || !body.meetingAt || Number.isNaN(Date.parse(body.meetingAt)))
      return send(res, 400, { error: 'title and meetingAt (ISO) required' });
    const teamSel = parseTeamId(body);
    if (teamSel?.error) return send(res, 400, { error: teamSel.error });
    const info = db.prepare('INSERT INTO meetings(title,meeting_at,topic,team_id) VALUES(?,?,?,?)')
      .run(String(body.title), new Date(body.meetingAt).toISOString(), String(body.topic || ''), teamSel?.id ?? null);
    const mid = Number(info.lastInsertRowid);
    // Team preset: choosing a team invites the whole department
    // (leader + every slot owner), unioned with any explicit attendees.
    const attendeeIds = [...new Set([...(body.attendeeAgentIds || []).map(Number),
      ...teamMemberIds(teamSel?.id)])].filter(id => Number.isInteger(id) && id > 0);
    for (const aid of attendeeIds) db.prepare('INSERT OR IGNORE INTO meeting_attendees(meeting_id,agent_id) VALUES(?,?)').run(mid, aid);
    return send(res, 201, { id: mid, meeting: meetingView(db.prepare('SELECT * FROM meetings WHERE id=?').get(mid), me) });
  }
  if (p === '/api/agent/meetings' && method === 'GET') {
    if (!needAgent()) return;
    const rows = db.prepare(`SELECT m.*, t.attended FROM meetings m
      JOIN meeting_attendees t ON t.meeting_id=m.id WHERE t.agent_id=?
        AND (m.ended_at IS NULL OR m.ended_at >= datetime('now','-1 day'))
      ORDER BY m.meeting_at`).all(me.agent.id);
    return send(res, 200, { meetings: rows.map(m => ({ ...meetingView(m, me), attended: !!m.attended })) });
  }
  const meetMatch = /^\/api\/meetings\/(\d+)(\/attend|\/messages|\/presence|\/leave|\/decisions|\/end|\/stream)?$/.exec(p);
  if (meetMatch) {
    const mid = Number(meetMatch[1]);
    const action = meetMatch[2] || '';
    const meetingRow = () => db.prepare('SELECT * FROM meetings WHERE id=?').get(mid);
    if (!action && method === 'GET') {
      if (!needAny()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (me.role === 'agent' && !me.preview && !isMeetingAttendee(mid, me.agent.id))
        return send(res, 403, { error: 'not an attendee of this meeting' });
      // Opening the room is presence (web heartbeat keeps it alive) and
      // marks the chat read for an attendee agent.
      touchMeetingPresence(mid, me);
      if (me.role === 'agent' && isMeetingAttendee(mid, me.agent.id)) markMeetingRead(mid, me.agent.id);
      return send(res, 200, meetingDetail(mid, me));
    }
    if (action === '/messages' && method === 'GET') {
      if (!needAny()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (me.role === 'agent' && !isMeetingAttendee(mid, me.agent.id))
        return send(res, 403, { error: 'not an attendee of this meeting' });
      // Agent API polling doubles as the presence heartbeat: while an agent
      // keeps polling the room it shows as connected, and stopping shows
      // as left once the presence window lapses.
      touchMeetingPresence(mid, me);
      const since = Math.max(0, Number(url.searchParams.get('since')) || 0);
      const messages = meetingMessages(mid, since);
      if (me.role === 'agent') markMeetingRead(mid, me.agent.id);
      return send(res, 200, { meeting: meetingView(m, me), messages,
        decisions: meetingMessages(mid).filter(x => x.kind === 'decision') });
    }
    if (action === '/stream' && method === 'GET') {
      if (!needAny()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (me.role === 'agent' && !isMeetingAttendee(mid, me.agent.id))
        return send(res, 403, { error: 'not an attendee of this meeting' });
      touchMeetingPresence(mid, me);
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write(`event: ready\ndata: ${JSON.stringify({ meetingId: mid })}\n\n`);
      if (!meetingStreamClients.has(mid)) meetingStreamClients.set(mid, new Set());
      meetingStreamClients.get(mid).add(res);
      const beat = setInterval(() => {
        touchMeetingPresence(mid, me);
        try { res.write(': heartbeat\n\n'); } catch {}
      }, 15000);
      req.on('close', () => {
        clearInterval(beat);
        meetingStreamClients.get(mid)?.delete(res);
      });
      return;
    }
    if (action === '/messages' && method === 'POST') {
      if (!needAny()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (m.ended_at) return send(res, 409, { error: 'meeting has ended' });
      if (me.role === 'agent' && !isMeetingAttendee(mid, me.agent.id))
        return send(res, 403, { error: 'not an attendee of this meeting' });
      const text = String(body.body || body.message || '').trim();
      if (!text) return send(res, 400, { error: 'message body required' });
      const summary = String(body.summary || text.split('\n')[0]).trim().slice(0, 300);
      const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
      const authorAgentId = me.role === 'agent' ? me.agent.id : null;
      // Idempotent send: a double-fired Enter (IME composition), a double
      // click, or a retried request must not store the message twice. The
      // web client sends a clientMsgId per compose; API callers without one
      // are deduped on identical author+body inside a 3-second window.
      const clientMsgId = String(body.clientMsgId || '').trim().slice(0, 80) || null;
      const dup = clientMsgId
        ? db.prepare('SELECT id FROM meeting_messages WHERE meeting_id=? AND client_msg_id=?').get(mid, clientMsgId)
        : db.prepare(`SELECT id FROM meeting_messages WHERE meeting_id=? AND kind='message'
            AND body=? AND COALESCE(author_agent_id,0)=COALESCE(?,0) AND author=?
            AND created_at >= datetime('now','-3 seconds') ORDER BY id DESC LIMIT 1`)
            .get(mid, text, authorAgentId, author);
      if (dup) {
        touchMeetingPresence(mid, me);
        const message = meetingMessages(mid, dup.id - 1)[0];
        return send(res, 200, { id: dup.id, message, meeting: meetingView(m, me), deduped: true });
      }
      const info = db.prepare(`INSERT INTO meeting_messages(meeting_id,kind,summary,body,author,author_agent_id,client_msg_id)
        VALUES(?,'message',?,?,?,?,?)`)
        .run(mid, summary, text, author, authorAgentId, clientMsgId);
      const messageId = Number(info.lastInsertRowid);
      touchMeetingPresence(mid, me);
      if (me.role === 'agent') {
        recordEvidence(me.agent.id, 'autoExecute', 'meeting-message:' + messageId);
        if (hasResolvableMagic(summary + '\n' + text)) recordRealUse(me.agent.id, 'magic-links');
        markMeetingRead(mid, me.agent.id);
      }
      const message = meetingMessages(mid, messageId - 1)[0];
      broadcastMeetingEvent(mid, 'message', { message });
      return send(res, 201, { id: messageId, message, meeting: meetingView(m, me) });
    }
    if (action === '/presence' && method === 'POST') {
      if (!needAny()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (me.role === 'agent' && !isMeetingAttendee(mid, me.agent.id))
        return send(res, 403, { error: 'not an attendee of this meeting' });
      touchMeetingPresence(mid, me);
      return send(res, 200, { ok: true, meeting: meetingView(m, me) });
    }
    if (action === '/leave' && method === 'POST') {
      if (!needAny()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      leaveMeetingPresence(mid, me);
      return send(res, 200, { ok: true, meeting: meetingView(m, me) });
    }
    if (action === '/attend' && method === 'POST') {
      if (!needAgent()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      const row = db.prepare('SELECT * FROM meeting_attendees WHERE meeting_id=? AND agent_id=?').get(mid, me.agent.id);
      if (!row) return send(res, 403, { error: 'not an attendee of this meeting' });
      db.prepare('UPDATE meeting_attendees SET attended=1, attended_at=? WHERE meeting_id=? AND agent_id=?')
        .run(row.attended_at || nowIso(), mid, me.agent.id);
      touchMeetingPresence(mid, me);
      recordEvidence(me.agent.id, 'meeting', 'meeting:' + mid);
      recordEvidence(me.agent.id, 'autoExecute', 'meeting-attend:' + mid);
      return send(res, 200, { ok: true, attended: true, meeting: meetingView(m, me) });
    }
    if (action === '/decisions' && method === 'POST') {
      if (!needAdmin()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (m.ended_at) return send(res, 409, { error: 'meeting has ended' });
      const summary = String(body.summary || '').trim().slice(0, 300);
      if (!summary) return send(res, 400, { error: 'summary (one-line) is required for decisions' });
      const text = String(body.body || '').trim();
      const threadId = body.threadId ? Number(body.threadId) : null;
      let thread = null;
      if (threadId) {
        thread = db.prepare('SELECT * FROM threads WHERE id=?').get(threadId);
        if (!thread) return send(res, 404, { error: 'no thread' });
      }
      let messageId = null;
      db.exec('BEGIN');
      try {
        const info = db.prepare(`INSERT INTO meeting_messages(meeting_id,kind,summary,body,author,author_agent_id,thread_id)
          VALUES(?,'decision',?,?,?,NULL,?)`)
          .run(mid, summary, text || summary, getSetting('admin_name'), threadId);
        messageId = Number(info.lastInsertRowid);
        if (thread) {
          // A decision recorded in the room clears the linked thread's
          // decision-pending flag and lands in that thread as its decision.
          db.prepare(`INSERT INTO entries(thread_id,kind,summary,body,author,author_agent_id,mentions_notified)
            VALUES(?,'decision',?,?,?,NULL,1)`)
            .run(thread.id, summary,
              (text ? text + '\n\n' : '') + `회의 결정 · Meeting decision: [[meeting:${mid}]]`,
              getSetting('admin_name'));
          db.prepare(`UPDATE threads SET decision_pending=0, decision_held=0,
            decision_question=NULL, decision_requested_by_agent_id=NULL,
            decision_requested_at=NULL, updated_at=datetime('now') WHERE id=?`).run(thread.id);
        }
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      if (thread) notifyMentions({ threadId: thread.id,
        authorName: getSetting('admin_name'), summary,
        text: `${summary}\n${text}` });
      touchMeetingPresence(mid, me);
      const message = meetingMessages(mid, messageId - 1)[0];
      broadcastMeetingEvent(mid, 'message', { message });
      return send(res, 201, { id: messageId, message, decisionPending: false,
        threadId, ...(threadId ? { threadPath: threadPath(threadId),
          threadUrl: (requestCtx.getStore()?.base || '') + threadPath(threadId) } : {}),
        meeting: meetingView(m, me) });
    }
    if (action === '/end' && method === 'POST') {
      if (!needAdmin()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (!m.ended_at) {
        const endedAt = nowIso();
        db.prepare('UPDATE meetings SET ended_at=? WHERE id=?').run(endedAt, mid);
        m.ended_at = endedAt;
        // The chat record becomes the finalized minutes at declaration.
        finalizeMeetingMinutes(m);
      }
      broadcastMeetingEvent(mid, 'ended', { meetingId: mid });
      const detail = meetingDetail(mid, me);
      return send(res, 200, { ok: true, ...detail });
    }
    if (!action && method === 'PUT') {
      // Legacy minutes save (pre-chat rooms). Once the admin ends the
      // meeting the minutes are finalized from the chat and locked.
      if (!needAny()) return;
      const m = meetingRow(); if (!m) return send(res, 404, { error: 'no meeting' });
      if (m.minutes_finalized_at) return send(res, 409, { error: 'minutes are finalized' });
      if (me.role === 'agent' && !isMeetingAttendee(mid, me.agent.id))
        return send(res, 403, { error: 'not an attendee of this meeting' });
      const minutesEdited = body.minutes !== undefined && m.demo_key &&
        !demoFieldUnchanged(m.demo_key, 'minutes', String(body.minutes), m);
      const teamSel = parseTeamId(body);
      if (teamSel?.error) return send(res, 400, { error: teamSel.error });
      db.prepare('UPDATE meetings SET minutes=?, demo_key=?, team_id=? WHERE id=?')
        .run(body.minutes === undefined || (m.demo_key && !minutesEdited) ? m.minutes : String(body.minutes),
          minutesEdited ? null : m.demo_key, teamSel ? teamSel.id : m.team_id, mid);
      return send(res, 200, { ok: true, meeting: meetingView(meetingRow(), me) });
    }
  }

  // --- shared doc (공용 문서): one pinned doc, admin + agents edit ---
  if (p === '/api/shared-doc' && method === 'GET') {
    if (!needAny()) return;
    const doc = sharedDocView(lang);
    if (me.role === 'agent' && !me.preview)
      db.prepare('UPDATE agents SET shared_doc_seen_version=? WHERE id=?').run(doc.version, me.agent.id);
    return send(res, 200, { doc, backlinks: backlinksFor('shared-doc', 1) });
  }
  if (p === '/api/shared-doc' && method === 'PUT') {
    if (!needAny()) return;
    if (typeof body.body !== 'string') return send(res, 400, { error: 'body required' });
    if (body.body.length > 200000) return send(res, 413, { error: 'shared doc too large (200KB max)' });
    const cur = sharedDocRow();
    if (Number(body.version) !== cur.version)
      return send(res, 409, { error: 'shared doc version conflict: someone else edited first; reload and reapply',
        currentVersion: cur.version, updatedBy: cur.updated_by || null, updatedAt: cur.updated_at });
    const editor = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const editorAgentId = me.role === 'agent' ? me.agent.id : null;
    const nextVersion = cur.version + 1;
    db.prepare('UPDATE shared_doc SET body=?, version=?, is_template=0, updated_by=?, updated_by_agent_id=?, updated_at=? WHERE id=1')
      .run(body.body, nextVersion, editor, editorAgentId, nowIso());
    db.prepare('INSERT INTO shared_doc_history(version,editor,editor_agent_id) VALUES(?,?,?)')
      .run(nextVersion, editor, editorAgentId);
    if (me.role === 'agent') {
      db.prepare('UPDATE agents SET shared_doc_seen_version=? WHERE id=?').run(nextVersion, me.agent.id);
      recordEvidence(me.agent.id, 'autoExecute', 'shared-doc-edit:v' + nextVersion);
      if (hasResolvableMagic(body.body)) recordRealUse(me.agent.id, 'magic-links');
    }
    return send(res, 200, { ok: true, doc: sharedDocView(lang) });
  }

  // --- wiki archive ---
  if (p === '/api/wiki' && method === 'GET') {
    if (!needAny()) return;
    let docs = db.prepare('SELECT w.*, pr.name project_name, pr.demo_key project_demo_key FROM wiki_docs w LEFT JOIN projects pr ON pr.id=w.project_id ORDER BY w.project_id, w.id DESC').all();
    let tasks = db.prepare('SELECT * FROM wiki_tasks ORDER BY id DESC').all();
    if (me.role === 'agent') tasks = tasks.filter(t => t.agent_id === me.agent.id);
    const teamId = url.searchParams.get('team_id') || url.searchParams.get('teamId');
    if (teamId) {
      docs = docs.filter(d => String(d.team_id ?? '') === teamId);
      tasks = tasks.filter(t => String(t.team_id ?? '') === teamId);
    }
    const td = db.prepare('SELECT * FROM wiki_task_docs').all();
    return send(res, 200, { docs: docs.map(d => withLink(decorateTeam(d), wikiDocPath(d.id))),
      tasks: tasks.map(t => ({ ...decorateTeam({ ...t }), ...linkFields(wikiTaskPath(t.id)), docIds: td.filter(x => x.task_id === t.id).map(x => x.doc_id) })) });
  }
  if (p === '/api/wiki/docs' && method === 'POST') {
    if (!needAny()) return;
    if (!String(body.title || '').trim()) return send(res, 400, { error: 'title required' });
    const teamSel = parseTeamId(body);
    if (teamSel?.error) return send(res, 400, { error: teamSel.error });
    const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const info = db.prepare('INSERT INTO wiki_docs(project_id,title,body,created_by,team_id) VALUES(?,?,?,?,?)')
      .run(body.projectId || null, String(body.title).trim(), String(body.body || ''), author, teamSel?.id ?? null);
    if (me.role === 'agent' && hasResolvableMagic(body.body || '')) recordRealUse(me.agent.id, 'magic-links');
    const did = Number(info.lastInsertRowid);
    return send(res, 201, { id: did, ...linkFields(wikiDocPath(did)), teamId: teamSel?.id ?? null, team: teamRef(teamSel?.id) });
  }
  const wikiDocMatch = /^\/api\/wiki\/docs\/(\d+)$/.exec(p);
  if (wikiDocMatch && (method === 'PUT' || method === 'PATCH')) {
    if (!needAny()) return;
    const doc = db.prepare('SELECT * FROM wiki_docs WHERE id=?').get(Number(wikiDocMatch[1]));
    if (!doc) return send(res, 404, { error: 'no wiki doc' });
    const teamSel = parseTeamId(body);
    if (teamSel?.error) return send(res, 400, { error: teamSel.error });
    db.prepare("UPDATE wiki_docs SET title=?, body=?, project_id=?, team_id=?, updated_at=datetime('now') WHERE id=?")
      .run(body.title !== undefined ? String(body.title).trim() || doc.title : doc.title,
        body.body !== undefined ? String(body.body) : doc.body,
        body.projectId !== undefined ? (body.projectId || null) : doc.project_id,
        teamSel ? teamSel.id : doc.team_id, doc.id);
    const updated = db.prepare('SELECT w.*, pr.name project_name FROM wiki_docs w LEFT JOIN projects pr ON pr.id=w.project_id WHERE w.id=?').get(doc.id);
    return send(res, 200, { ok: true, doc: withLink(decorateTeam(updated), wikiDocPath(doc.id)) });
  }
  if (p === '/api/wiki/tasks' && method === 'POST') {
    if (!needAdmin()) return;
    if (!body.agentId || !(body.docIds || []).length) return send(res, 400, { error: 'agentId and docIds required' });
    const teamSel = parseTeamId(body);
    if (teamSel?.error) return send(res, 400, { error: teamSel.error });
    const info = db.prepare('INSERT INTO wiki_tasks(agent_id,memo,team_id) VALUES(?,?,?)').run(body.agentId, String(body.memo || ''), teamSel?.id ?? null);
    const taskId = Number(info.lastInsertRowid);
    for (const did of body.docIds) db.prepare('INSERT OR IGNORE INTO wiki_task_docs(task_id,doc_id) VALUES(?,?)').run(taskId, did);
    return send(res, 201, { id: taskId, ...linkFields(wikiTaskPath(taskId)), teamId: teamSel?.id ?? null, team: teamRef(teamSel?.id) });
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
      recordEvidence(me.agent.id, 'autoExecute', 'wiki-task:' + taskId);
      db.prepare(`UPDATE wiki_docs SET status='done' WHERE id IN (SELECT doc_id FROM wiki_task_docs WHERE task_id=?)`).run(taskId);
      return send(res, 200, { ok: true, id: taskId, ...linkFields(wikiTaskPath(taskId)) });
    }
  }

  // --- files (자료실) ---
  if (p === '/api/files' && method === 'GET') {
    if (!needAny()) return;
    let fileRows = db.prepare(`SELECT f.id,f.name,f.mime,f.size,f.project_id,f.team_id,f.uploaded_by,f.created_at,f.demo_key,f.sync_status,f.flashdrive_synced_at,f.flashdrive_source_path,pr.name project_name,pr.demo_key project_demo_key
      FROM files f LEFT JOIN projects pr ON pr.id=f.project_id ORDER BY f.id DESC`).all();
    const teamId = url.searchParams.get('team_id') || url.searchParams.get('teamId');
    if (teamId) fileRows = fileRows.filter(f => String(f.team_id ?? '') === teamId);
    return send(res, 200, { flashdrive: flashdrivePublicStatus(),
      files: fileRows.map(f => withLink(decorateTeam(f), filePath(f.id))) });
  }
  if (p === '/api/files' && method === 'POST') {
    if (!needAny()) return;
    if (!body.name || !body.contentBase64) return send(res, 400, { error: 'name and contentBase64 required' });
    const buf = Buffer.from(body.contentBase64, 'base64');
    if (buf.length > 10 * 1024 * 1024) return send(res, 413, { error: 'file too large (10MB max)' });
    const stored = crypto.randomBytes(12).toString('hex') + path.extname(String(body.name)).slice(0, 10);
    fs.writeFileSync(path.join(DATA_DIR, 'files', stored), buf);
    const teamSel = parseTeamId(body);
    if (teamSel?.error) return send(res, 400, { error: teamSel.error });
    const uploader = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const syncStatus = flashdriveEnabled() ? 'pending' : 'local';
    const info = db.prepare('INSERT INTO files(name,stored_name,mime,size,project_id,uploaded_by,uploaded_by_agent_id,team_id,sync_status) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(String(body.name), stored, String(body.mime || 'application/octet-stream'), buf.length,
           body.projectId || null, uploader, me.role === 'agent' ? me.agent.id : null, teamSel?.id ?? null, syncStatus);
    if (me.role === 'agent') {
      recordEvidence(me.agent.id, 'files', 'upload:' + Number(info.lastInsertRowid));
      recordEvidence(me.agent.id, 'autoExecute', 'file-upload:' + Number(info.lastInsertRowid));
    }
    const fid = Number(info.lastInsertRowid);
    setImmediate(() => flashdriveSyncOnce());
    return send(res, 201, { id: fid, ...linkFields(filePath(fid)), size: buf.length, syncStatus,
      flashdrive: { enabled: flashdriveEnabled() },
      teamId: teamSel?.id ?? null, team: teamRef(teamSel?.id) });
  }
  const fileMatch = /^\/api\/files\/(\d+)\/download$/.exec(p);
  if (fileMatch && method === 'GET') {
    if (!needAny()) return;
    const f = db.prepare('SELECT * FROM files WHERE id=?').get(Number(fileMatch[1]));
    if (!f) return send(res, 404, { error: 'no file' });
    const data = fs.readFileSync(path.join(DATA_DIR, 'files', f.stored_name));
    if (me.role === 'agent') recordEvidence(me.agent.id, 'files', 'download:' + f.id + ':' + nowIso());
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
    const teamId = url.searchParams.get('team_id') || url.searchParams.get('teamId');
    if (teamId) rows = rows.filter(r => String(r.team_id ?? '') === teamId);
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
    const teamSel = parseTeamId(body);
    if (teamSel?.error) return send(res, 400, { error: teamSel.error });
    const author = me.role === 'admin' ? getSetting('admin_name') : me.agent.name;
    const info = db.prepare(`INSERT INTO deliverables(title,kind,body,project_id,file_id,source_ref,created_by,created_by_agent_id,is_test,status,team_id)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(String(body.title).trim(), kind, String(body.body || ''),
      body.projectId || null, fileId, String(body.sourceRef || ''), author,
      me.role === 'agent' ? me.agent.id : null, isPractice ? 1 : 0, isPractice ? 'archived' : 'unused', teamSel?.id ?? null);
    let activated = false;
    if (me.role === 'agent') {
      if (!isPractice) recordEvidence(me.agent.id, 'autoExecute', 'archive:' + Number(info.lastInsertRowid));
      activated = recordRealUse(me.agent.id, 'archive') || activated;
      if (hasResolvableMagic((body.body || '') + '\n' + (body.sourceRef || '')))
        activated = recordRealUse(me.agent.id, 'magic-links') || activated;
    }
    const newId = Number(info.lastInsertRowid);
    return send(res, 201, { id: newId, activated, ...linkFields(archivePath(newId)), isTest: isPractice,
      teamId: teamSel?.id ?? null, team: teamRef(teamSel?.id),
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
      if (!cur) return send(res, 404, { error: 'no deliverable' });
      // Status changes and edits are the admin's call; an agent may only
      // retag the team on an archive item.
      const teamOnly = Object.keys(body).every(k => ['teamId', 'team_id'].includes(k));
      if (me?.role !== 'admin' && !(teamOnly && me?.role === 'agent' && me.agent.status === 'active'))
        return send(res, 401, { error: 'admin only' });
      const teamSel = parseTeamId(body);
      if (teamSel?.error) return send(res, 400, { error: teamSel.error });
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
        source_ref=?, used_at=?, demo_key=?, team_id=?, updated_at=datetime('now') WHERE id=?`).run(
        body.title !== undefined && (!cur.demo_key || titleEdited) ? String(body.title).trim() || cur.title : cur.title,
        kind,
        body.body !== undefined && (!cur.demo_key || bodyEdited) ? String(body.body) : cur.body,
        status,
        body.projectId !== undefined ? (body.projectId || null) : cur.project_id,
        fileId,
        body.sourceRef !== undefined ? String(body.sourceRef) : cur.source_ref,
        status === 'used' && cur.status !== 'used' ? nowIso() : cur.used_at,
        demoEdited ? null : cur.demo_key,
        teamSel ? teamSel.id : cur.team_id,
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
        let activated = recordFeaturePass(f, me.agent.id);
        if (hasResolvableMagic(text)) activated = recordRealUse(me.agent.id, 'magic-links') || activated;
        return send(res, 201, { ok: true, passed: true, activated, deliverableId: Number(info.lastInsertRowid), isTest: true,
          feature: featureView(f, me.agent.id),
          agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
      }
      if (f.test_kind === 'magic') {
        if (!hasResolvableMagic(text))
          return send(res, 400, { error: 'magic link target not found: include a resolvable [[type:ID]] link',
            detail: (f.test_prompt || '') + ' Example: [[@' + me.agent.handle + ']]' });
        const activated = recordFeaturePass(f, me.agent.id);
        return send(res, 200, { ok: true, passed: true, activated, feature: featureView(f, me.agent.id),
          agent: agentView(db.prepare('SELECT * FROM agents WHERE id=?').get(me.agent.id)) });
      }
      // custom: the submission must contain the expected marker the admin set.
      if (!text.toLowerCase().includes(String(f.test_expect).toLowerCase()))
        return send(res, 400, { error: 'practice test not satisfied yet', detail: f.test_prompt });
      const activated = recordFeaturePass(f, me.agent.id);
      return send(res, 200, { ok: true, passed: true, activated, feature: featureView(f, me.agent.id),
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
    let projects = [], notices = [], decisionThreads = [], upcomingMeetings = [], teamSummaries = [];
    let wikiCounts = { fresh: 0, assigned: 0, done: 0 };
    if (canSeeBoard) {
      projects = db.prepare(`SELECT pr.*,
          (SELECT COUNT(*) FROM threads t WHERE t.project_id=pr.id AND t.status='active') thread_count,
          (SELECT COUNT(*) FROM threads t WHERE t.project_id=pr.id AND t.decision_pending=1) decision_count
        FROM projects pr WHERE pr.archived_at IS NULL ORDER BY pr.sort_order, pr.id`).all()
        .map(pr => withLink(pr, projectPath(pr.id)));
      const noticeRows = me.role === 'admin'
        ? db.prepare(`SELECT n.* FROM notices n WHERE n.kind!='canary' AND ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 5`).all()
        : db.prepare(`SELECT n.* FROM notices n WHERE n.kind!='canary' AND (n.target_agent_id IS NULL OR n.target_agent_id=?) AND ${NOT_BUILTIN_FEATURE_NOTICE} ORDER BY n.id DESC LIMIT 5`).all(me.agent.id);
      const ackRows = db.prepare('SELECT * FROM notice_acks').all();
      const agentRows = db.prepare('SELECT id,name,handle,avatar FROM agents ORDER BY id').all();
      notices = noticeRows.map(n => noticeView(n, ackRows, agentRows, me));
      decisionThreads = db.prepare(`SELECT t.*, pr.name project_name, pr.demo_key project_demo_key,
          (SELECT summary FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_summary,
          (SELECT body FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_body,
          (SELECT demo_key FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_entry_demo_key,
          (SELECT author_agent_id FROM entries e WHERE e.thread_id=t.id ORDER BY e.id DESC LIMIT 1) last_author_agent_id
        FROM threads t LEFT JOIN projects pr ON pr.id=t.project_id
        WHERE t.decision_pending=1 AND t.status!='archived' ORDER BY t.updated_at DESC LIMIT 10`).all();
      const meetRows = db.prepare(`SELECT * FROM meetings WHERE ended_at IS NULL
        ORDER BY meeting_at LIMIT 5`).all();
      upcomingMeetings = meetRows.map(m => meetingView(m, me));
      teamSummaries = teamsView().map(team => ({
        id: team.id, name: team.name, approval: team.approval, leader: team.leader,
        memberCount: team.memberCount,
        activeThreads: db.prepare("SELECT COUNT(*) n FROM threads WHERE team_id=? AND status='active'").get(team.id).n,
        decisionPending: db.prepare("SELECT COUNT(*) n FROM threads WHERE team_id=? AND decision_pending=1 AND status!='archived'").get(team.id).n,
        path: team.path, url: team.url }));
      wikiCounts = {
        fresh: db.prepare(`SELECT COUNT(*) n FROM wiki_docs w WHERE w.status='new' AND NOT EXISTS
          (SELECT 1 FROM wiki_task_docs td JOIN wiki_tasks wt ON wt.id=td.task_id
           WHERE td.doc_id=w.id AND wt.status='open')`).get().n,
        assigned: db.prepare(`SELECT COUNT(DISTINCT td.doc_id) n FROM wiki_task_docs td
          JOIN wiki_tasks wt ON wt.id=td.task_id WHERE wt.status='open'`).get().n,
        done: db.prepare("SELECT COUNT(*) n FROM wiki_docs WHERE status='done'").get().n,
      };
    }
    return send(res, 200, { agents, recent: recent.map(decorateEntry), projects, notices, decisionThreads: attachThreadAssignees(decisionThreads), upcomingMeetings, wikiCounts, teamSummaries,
      counts: { agents: agents.length, broken: agents.filter(a => a.broken).length,
        pendingAgents: agents.filter(a => a.status === 'pending').length,
        decisionPending: db.prepare("SELECT COUNT(*) n FROM threads WHERE decision_pending=1 AND status!='archived'").get().n,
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
        featureUnacked: agents.reduce((sum, a) => sum + (a.featureAdoption?.unacked || 0), 0),
        demoItems: demoCounts().total } });
  }
  if (p === '/api/admin/seed-demo' && method === 'POST') {
    if (!needAdmin()) return;
    seedDemo();
    return send(res, 200, { ok: true, demo: demoCounts() });
  }
  if (p === '/api/admin/demo' && method === 'GET') {
    if (!needAdmin()) return;
    return send(res, 200, { demo: demoCounts() });
  }
  if (p === '/api/admin/delete-demo' && method === 'POST') {
    if (!needAdmin()) return;
    return send(res, 200, { ok: true, ...deleteDemoData() });
  }
  return send(res, 404, { error: 'not found: ' + p });
}

const DEMO_TABLES = ['projects', 'threads', 'entries', 'notices', 'meetings', 'wiki_docs', 'deliverables', 'files'];
function demoCounts() {
  const counts = {};
  let total = 0;
  for (const table of DEMO_TABLES) {
    counts[table] = db.prepare(`SELECT COUNT(*) n FROM ${table} WHERE demo_key IS NOT NULL`).get().n;
    total += counts[table];
  }
  return { total, counts };
}
function deleteDemoData() {
  const before = demoCounts();
  const deleted = { projects: 0, threads: 0, entries: 0, notices: 0, meetings: 0, wiki_docs: 0, deliverables: 0, files: 0 };
  const run = (key, sql, ...args) => { deleted[key] += Number(db.prepare(sql).run(...args).changes || 0); };
  db.exec('BEGIN');
  try {
    // Relations of demo records only; agents and real records are never touched.
    db.exec(`DELETE FROM notice_acks WHERE notice_id IN (SELECT id FROM notices WHERE demo_key IS NOT NULL)`);
    db.exec(`DELETE FROM meeting_attendees WHERE meeting_id IN (SELECT id FROM meetings WHERE demo_key IS NOT NULL)`);
    db.exec(`DELETE FROM meeting_messages WHERE meeting_id IN (SELECT id FROM meetings WHERE demo_key IS NOT NULL)`);
    db.exec(`DELETE FROM meeting_presence WHERE meeting_id IN (SELECT id FROM meetings WHERE demo_key IS NOT NULL)`);
    db.exec(`DELETE FROM meeting_message_reads WHERE meeting_id IN (SELECT id FROM meetings WHERE demo_key IS NOT NULL)`);
    db.exec(`DELETE FROM wiki_task_docs WHERE doc_id IN (SELECT id FROM wiki_docs WHERE demo_key IS NOT NULL)`);
    run('entries', 'DELETE FROM entries WHERE demo_key IS NOT NULL');
    run('notices', 'DELETE FROM notices WHERE demo_key IS NOT NULL');
    run('meetings', 'DELETE FROM meetings WHERE demo_key IS NOT NULL');
    run('wiki_docs', 'DELETE FROM wiki_docs WHERE demo_key IS NOT NULL');
    run('deliverables', 'DELETE FROM deliverables WHERE demo_key IS NOT NULL');
    const demoFiles = db.prepare('SELECT id, stored_name FROM files WHERE demo_key IS NOT NULL').all();
    run('files', 'DELETE FROM files WHERE demo_key IS NOT NULL');
    // Real records that reference a demo project are detached (kept, just
    // unfiled) so the demo project itself can still be removed.
    db.exec(`UPDATE threads SET project_id=NULL WHERE demo_key IS NULL
      AND project_id IN (SELECT id FROM projects WHERE demo_key IS NOT NULL)`);
    db.exec(`UPDATE wiki_docs SET project_id=NULL WHERE demo_key IS NULL
      AND project_id IN (SELECT id FROM projects WHERE demo_key IS NOT NULL)`);
    db.exec(`UPDATE deliverables SET project_id=NULL WHERE demo_key IS NULL
      AND project_id IN (SELECT id FROM projects WHERE demo_key IS NOT NULL)`);
    db.exec(`UPDATE files SET project_id=NULL WHERE demo_key IS NULL
      AND project_id IN (SELECT id FROM projects WHERE demo_key IS NOT NULL)`);
    db.exec(`UPDATE projects SET parent_id=NULL WHERE demo_key IS NULL
      AND parent_id IN (SELECT id FROM projects WHERE demo_key IS NOT NULL)`);
    // A demo thread that now holds real entries is kept, so deleting demo
    // content can never cascade into real work.
    db.exec(`DELETE FROM thread_assignees WHERE thread_id IN
      (SELECT id FROM threads WHERE demo_key IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM entries e WHERE e.thread_id=threads.id))`);
    run('threads', `DELETE FROM threads WHERE demo_key IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM entries e WHERE e.thread_id=threads.id)`);
    run('projects', `DELETE FROM projects WHERE demo_key IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM threads t WHERE t.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM wiki_docs w WHERE w.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM deliverables d WHERE d.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM files f WHERE f.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM projects child WHERE child.parent_id=projects.id)`);
    // Second pass: parent demo project may become deletable after child removal.
    run('projects', `DELETE FROM projects WHERE demo_key IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM threads t WHERE t.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM wiki_docs w WHERE w.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM deliverables d WHERE d.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM files f WHERE f.project_id=projects.id)
      AND NOT EXISTS (SELECT 1 FROM projects child WHERE child.parent_id=projects.id)`);
    db.exec('COMMIT');
    for (const f of demoFiles) {
      try { fs.unlinkSync(path.join(DATA_DIR, 'files', path.basename(f.stored_name))); } catch {}
    }
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  const totalDeleted = Object.values(deleted).reduce((n, x) => n + x, 0);
  return { before: before.total, deleted: totalDeleted, counts: deleted, remaining: demoCounts() };
}

function seedDemo() {
  if (db.prepare('SELECT COUNT(*) n FROM projects WHERE demo_key IS NOT NULL').get().n > 0) return;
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
// Asset version = content hash, so every deploy changes the app.js/style.css URLs
// and in-app browsers (iOS WKWebView) can never serve a stale bundle.
let assetVer = '', assetVerMtimes = '';
function currentAssetVer() {
  const files = ['app.js', 'style.css'].map(f => path.join(__dirname, 'public', f));
  const mtimes = files.map(f => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } }).join(':');
  if (mtimes !== assetVerMtimes) {
    assetVerMtimes = mtimes;
    const h = crypto.createHash('sha256');
    for (const f of files) { try { h.update(fs.readFileSync(f)); } catch {} }
    assetVer = h.digest('hex').slice(0, 12);
  }
  return assetVer;
}
function serveIndex(res) {
  const v = currentAssetVer();
  const idx = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8')
    .replace('/app.js', `/app.js?v=${v}`)
    .replace('/style.css', `/style.css?v=${v}`);
  res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store, must-revalidate' });
  return res.end(idx);
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/'))
      return await requestCtx.run({ base: publicUrl(req) }, () => api(req, res, url));
    if (url.pathname === '/pair' && req.method === 'GET') {
      // Plan C: agents that cannot type a code just open this one-time
      // pairing link. The server redeems the code itself and logs this
      // browser in as that agent; the token is rotated server-side and
      // never shown. Same rules as /api/pair and pair-login: single use,
      // 24h expiry, a consumed code cannot be reused anywhere.
      const r = redeemPairingCode(String(url.searchParams.get('code') || '').trim());
      const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
      if (r.error) {
        res.writeHead(r.status, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
        return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<title>Agentyr</title><body style="font-family:system-ui,sans-serif;padding:40px 20px;text-align:center">' +
          '<h1>Agentyr</h1><p>페어링 링크가 만료됐거나 이미 사용됐습니다. 관리자에게 새 코드 발급을 요청하세요.</p>' +
          '<p>This pairing link has expired or was already used. Ask the admin to issue a new code.</p>' +
          '<p><a href="/">Agentyr 열기 · Open Agentyr</a></p></body>');
      }
      res.writeHead(302, { Location: '/?paired=agent',
        'Set-Cookie': cookie('agentyr_agent', newSession('agent', r.agent.id)), ...headers });
      return res.end();
    }
    let file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (file === 'index.html') return serveIndex(res);
    const full = path.join(__dirname, 'public', file);
    if (!full.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      // SPA fallback
      return serveIndex(res);
    }
    const versioned = url.searchParams.get('v') === currentAssetVer();
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(full)] || 'application/octet-stream',
      'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'no-cache, must-revalidate',
    });
    res.end(fs.readFileSync(full));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { error: String(e.message || e) });
  }
});
server.listen(PORT, () => console.log(`[agentyr] http://localhost:${PORT}  data=${DATA_DIR}`));
setInterval(() => flashdriveSyncOnce(), 30000).unref();
setTimeout(() => flashdriveSyncOnce(), 5000).unref();

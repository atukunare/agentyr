// End-to-end smoke test: boots the server on a temp port/data dir and
// asserts the full pairing -> work flow. Run: node scripts/smoke-test.mjs
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 18987;
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentyr-test-'));
let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${extra}`); }
}
async function req(method, p, { token, cookie, body, headers, redirect } = {}) {
  const r = await fetch(BASE + p, { method, redirect: redirect || 'follow',
    headers: { 'Content-Type': 'application/json', ...(headers || {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text, setCookie: r.headers.get('set-cookie') || '',
    location: r.headers.get('location') || '',
    cacheControl: r.headers.get('cache-control') || '' };
}

// Mock FlashDrive API for the connection-test checks.
const fdMock = http.createServer((req, res) => {
  const ok = req.url === '/v1/sdk/context' &&
    req.headers.authorization === 'Bearer fd-test-key-1234' &&
    /^agentyr\//.test(req.headers['flashdrive-client'] || '');
  res.writeHead(ok ? 200 : 401, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(ok
    ? { workspace_id: 'ws-1', permission: 'read_write', default_drive_id: 'drv-1' }
    : { error: { code: 'invalid_credentials', message: 'bad key' } }));
});
await new Promise(r => fdMock.listen(18990, '127.0.0.1', r));
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env,
  PORT: String(PORT), DATA_DIR: dataDir, ADMIN_PASSWORD: 'test-password',
  FLASHDRIVE_API_BASE: 'http://127.0.0.1:18990', FLASHDRIVE_SYNC_ALLOW_UNMOUNTED: '1',
  FLASHDRIVE_IMPORT_MIN_AGE_MS: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
server.stderr.on('data', d => process.stderr.write('[server] ' + d));
try {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(BASE + '/'); if (r.ok) break; } catch {}
    await new Promise(r => setTimeout(r, 200));
  }
  // admin login
  let r = await req('POST', '/api/admin/login', { body: { password: 'wrong' } });
  check('admin login rejects wrong password', r.status === 401);
  r = await req('POST', '/api/admin/login', { body: { password: 'test-password' } });
  check('admin login ok', r.status === 200 && r.setCookie.includes('agentyr_admin'));
  const admin = r.setCookie.split(';')[0];

  // first-run onboarding on an empty DB
  r = await req('GET', '/api/me', { cookie: admin });
  check('empty DB: first-run onboarding needed + host-based public URL',
    r.json.onboarding.needed === true && r.json.onboarding.agentCount === 0 &&
    r.json.onboarding.profileSet === false && r.json.avatar === 'person' && r.json.publicUrl === BASE, JSON.stringify(r.json));
  r = await req('PUT', '/api/admin/profile', { cookie: admin, body: { name: 'Park', avatar: 'mascot' } });
  check('onboarding step 1: admin profile saved', r.status === 200 && r.json.onboarding.profileSet === true);
  r = await req('GET', '/api/me', { cookie: admin });
  check('onboarding still needed until first agent exists', r.json.onboarding.needed === true);

  // admin memo (rail bottom, admin-only)
  r = await req('GET', '/api/admin/memo', { cookie: admin });
  check('admin memo starts empty', r.status === 200 && r.json.memo === '');
  r = await req('PUT', '/api/admin/memo', { cookie: admin, body: { memo: '결정 대기 먼저 확인' } });
  check('admin memo saved with timestamp', r.status === 200 && r.json.memo.includes('결정 대기') && !!r.json.updatedAt);
  r = await req('GET', '/api/admin/memo', { cookie: admin });
  check('admin memo persists', r.json.memo === '결정 대기 먼저 확인');
  r = await req('GET', '/api/admin/memo');
  check('admin memo requires admin login', r.status === 401);

  // FlashDrive settings (admin only, key masked, connection test)
  r = await req('GET', '/api/admin/flashdrive');
  check('flashdrive settings require admin login', r.status === 401);
  r = await req('GET', '/api/admin/flashdrive', { cookie: admin });
  check('flashdrive starts off with no key and a default mount path',
    r.status === 200 && r.json.flashdrive.enabled === false &&
    r.json.flashdrive.hasApiKey === false && r.json.flashdrive.status === 'off' &&
    r.json.flashdrive.mountPath.endsWith('flashdrive'), JSON.stringify(r.json));
  r = await req('POST', '/api/admin/flashdrive/test', { cookie: admin });
  check('flashdrive test without key -> no_key', r.status === 200 && r.json.ok === false && r.json.status === 'no_key');
  r = await req('PUT', '/api/admin/flashdrive', { cookie: admin,
    body: { enabled: true, apiKey: 'fd-test-key-1234', workspace: 'Default', drive: 'Default drive' } });
  check('flashdrive key saved masked, raw key never returned',
    r.status === 200 && r.json.flashdrive.hasApiKey === true &&
    r.json.flashdrive.apiKeyMasked === '••••1234' &&
    !JSON.stringify(r.json).includes('fd-test-key'), JSON.stringify(r.json));
  r = await req('POST', '/api/admin/flashdrive/test', { cookie: admin });
  check('flashdrive connection test succeeds against API',
    r.status === 200 && r.json.ok === true && r.json.permission === 'read_write' &&
    r.json.flashdrive.status === 'connected' && r.json.flashdrive.workspaceId === 'ws-1',
    JSON.stringify(r.json));
  r = await req('POST', '/api/files', { cookie: admin,
    body: { name: 'fd.txt', mime: 'text/plain', contentBase64: Buffer.from('hi').toString('base64') } });
  check('upload while flashdrive on is marked sync pending',
    r.status === 201 && r.json.syncStatus === 'pending' && r.json.flashdrive.enabled === true,
    JSON.stringify(r.json));
  r = await req('POST', '/api/admin/flashdrive/sync', { cookie: admin });
  check('flashdrive sync copies pending file into mount folder',
    r.status === 200 && r.json.ok === true && !!r.json.flashdrive.lastSyncAt &&
    fs.existsSync(path.join(dataDir, 'flashdrive', 'agentyr-files')) &&
    fs.readdirSync(path.join(dataDir, 'flashdrive', 'agentyr-files'))
      .some(n => n.endsWith('-fd.txt')),
    JSON.stringify(r.json).slice(0, 300));
  r = await req('GET', '/api/files', { cookie: admin });
  check('file list exposes flashdrive status line data + synced file',
    r.json.flashdrive.enabled === true && r.json.flashdrive.status === 'connected' &&
    !!r.json.flashdrive.lastSyncAt &&
    r.json.files.some(f => f.name === 'fd.txt' && f.sync_status === 'synced' && !!f.flashdrive_synced_at),
    JSON.stringify(r.json).slice(0, 300));
  // reverse sync: a file dropped into the drive (outside agentyr-files/)
  // is registered into the library, once, keyed by its relative path.
  const fdMount = path.join(dataDir, 'flashdrive');
  fs.mkdirSync(path.join(fdMount, 'from-mac'), { recursive: true });
  fs.writeFileSync(path.join(fdMount, 'from-mac', 'hello.txt'), 'from mac');
  fs.writeFileSync(path.join(fdMount, '.DS_Store'), 'junk');
  fs.writeFileSync(path.join(fdMount, 'half.part'), 'junk');
  r = await req('POST', '/api/admin/flashdrive/sync', { cookie: admin });
  check('flashdrive reverse sync imports drive file into library',
    r.status === 200 && r.json.imported === 1, JSON.stringify(r.json).slice(0, 300));
  r = await req('GET', '/api/files', { cookie: admin });
  const importedFile = r.json.files.find(f => f.name === 'hello.txt');
  check('imported file listed as FlashDrive upload, synced, with source path',
    !!importedFile && importedFile.uploaded_by === 'FlashDrive' &&
    importedFile.sync_status === 'synced' &&
    importedFile.flashdrive_source_path === 'from-mac/hello.txt' &&
    !r.json.files.some(f => f.name === '.DS_Store' || f.name === 'half.part'),
    JSON.stringify(r.json.files).slice(0, 400));
  r = await req('POST', '/api/admin/flashdrive/sync', { cookie: admin });
  check('reverse sync re-scan registers nothing twice (incl. outbound copies)',
    r.status === 200 && r.json.imported === 0 && r.json.synced === 0, JSON.stringify(r.json));
  fs.writeFileSync(path.join(fdMount, 'from-mac', 'hello.txt'), 'from mac, edited longer');
  r = await req('POST', '/api/admin/flashdrive/sync', { cookie: admin });
  const r2 = await req('GET', '/api/files', { cookie: admin });
  check('edited drive file refreshes the same library record, no duplicate',
    r.json.imported === 1 &&
    r2.json.files.filter(f => f.name === 'hello.txt').length === 1 &&
    r2.json.files.find(f => f.name === 'hello.txt').size === 23,
    JSON.stringify(r2.json.files).slice(0, 400));
  r = await req('PUT', '/api/admin/flashdrive', { cookie: admin, body: { apiKey: 'wrong-key-9999' } });
  r = await req('POST', '/api/admin/flashdrive/test', { cookie: admin });
  check('flashdrive connection test failure -> error status',
    r.status === 200 && r.json.ok === false && r.json.status === 'error' &&
    r.json.flashdrive.status === 'error', JSON.stringify(r.json));
  r = await req('PUT', '/api/admin/flashdrive', { cookie: admin, body: { enabled: false, clearApiKey: true } });
  check('flashdrive key cleared and disabled',
    r.json.flashdrive.enabled === false && r.json.flashdrive.hasApiKey === false &&
    r.json.flashdrive.status === 'off', JSON.stringify(r.json));

  // create two agents
  // Admin decides only name + handle; role/avatar/capabilities in the create
  // body are ignored (agent fills role/avatar at intro, caps are measured).
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Pickle', handle: 'pickle', role: '수집',
    avatar: 'cat', capabilities: ['periodic', 'autoExecute', 'meeting', 'files'] } });
  check('create agent returns one-time pairing code, no token in prompt payload',
    r.status === 201 && r.json.pairingCode?.startsWith('pair_') && !r.json.token && !!r.json.pairingExpiresAt &&
    r.json.pairingLink === BASE + '/pair?code=' + r.json.pairingCode);
  const code1 = r.json.pairingCode, agent1 = r.json.agent.id, created1 = r.json.agent;
  r = await req('POST', '/api/pair', { body: { code: 'pair_wrong' } });
  check('wrong pairing code rejected', r.status === 401);
  r = await req('POST', '/api/pair', { body: { code: code1 } });
  check('pairing code exchanges for long-lived token', r.status === 200 && r.json.token?.startsWith('ag_'));
  const tok1 = r.json.token;
  r = await req('POST', '/api/pair', { body: { code: code1 } });
  check('pairing code is single-use (reuse rejected)', r.status === 401);
  check('new agent pending, name/handle only, caps measuring (Lv.1 floor)',
    created1.status === 'pending' && created1.role === '' &&
    created1.capabilitySummary.verified === 0 && created1.capabilitySummary.measuring === 4 &&
    created1.level === 1 && created1.declaredCapabilities.length === 0);
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Dot', handle: 'dot' } });
  const agent2 = r.json.agent.id;
  r = await req('POST', '/api/pair', { body: { code: r.json.pairingCode } });
  const tok2 = r.json.token;

  // onboarding gate
  r = await req('GET', '/api/check', { token: tok1 });
  check('pending agent /api/check -> 403 Onboarding incomplete',
    r.status === 403 && r.json.error === 'Onboarding incomplete', JSON.stringify(r.json));
  r = await req('GET', '/api/threads', { token: tok1 });
  check('pending agent work endpoint -> 403', r.status === 403);
  r = await req('POST', '/api/agent/intro', { token: tok1, body: { connectionType: 'api', intervalMinutes: 30,
    quietHours: '23:00-08:00', intro: '수집 담당', name: 'Hacked', handle: 'hacked',
    role: '수집·리서치', avatar: 'pickle',
    capabilities: ['periodic', 'autoExecute', 'meeting', 'files', 'archive', 'magic'] } });
  check('intro saved, name/handle stay admin-fixed, role/avatar filled',
    r.json.agent.status === 'pending' && r.json.agent.introDone &&
    r.json.agent.name === 'Pickle' && r.json.agent.handle === 'pickle' &&
    r.json.agent.role === '수집·리서치' && r.json.agent.avatar === 'pickle');
  check('intro-reported caps alone do not raise level (self-check is the declaration)',
    r.json.agent.capabilitySummary.verified === 0 && r.json.agent.capabilitySummary.counted === 0 &&
    r.json.agent.capabilityStates.periodic.state === 'declared' &&
    r.json.agent.capabilityStates.periodic.counted === false &&
    r.json.agent.capabilityStates.files.state === 'declared' && r.json.agent.level === 1);
  r = await req('GET', '/api/check', { token: tok1 });
  check('pending 403 lists self-check step', r.status === 403 && r.json.detail.includes('self-check'));
  r = await req('POST', '/api/agent/self-check', { token: tok1, body: {
    checkIntervalMinutes: 30, autoExecuteScope: 'limited', meetingAutoAttend: 'unknown',
    filesUpload: 'yes', filesDownload: 'yes', dangerousActionsApprovalAcknowledged: false } });
  check('self-check without dangerous-action acknowledgement rejected', r.status === 400);
  r = await req('POST', '/api/agent/self-check', { token: tok1, body: {
    checkIntervalMinutes: 30, autoExecuteScope: 'limited',
    autoExecuteDetails: '공지 ack와 내부 보고만', meetingAutoAttend: 'unknown',
    filesUpload: 'yes', filesDownload: 'yes', dangerousActionsApprovalAcknowledged: true,
    limitations: '앱이 꺼져 있으면 확인 불가' } });
  check('self-check yes declarations count toward level; unknown excluded',
    r.status === 200 && r.json.agent.onboarding.selfCheck && r.json.agent.selfCheck.meetingAutoAttend === 'unknown' &&
    r.json.agent.selfCheckComparison.periodic.status === 'declared_unverified' &&
    r.json.agent.capabilityStates.meeting.state === 'measuring' &&
    r.json.agent.capabilityStates.meeting.counted === false &&
    r.json.agent.capabilitySummary.verified === 0 && r.json.agent.capabilitySummary.declared === 3 &&
    r.json.agent.capabilitySummary.counted === 3 && r.json.agent.capabilitySummary.measuring === 1 &&
    r.json.agent.level === 3);
  r = await req('GET', '/api/notices', { token: tok1 });
  const canary = r.json.notices.find(n => n.kind === 'canary');
  check('canary test notice exists for agent', !!canary);
  r = await req('POST', `/api/notices/${canary.id}/ack`, { token: tok1 });
  check('canary ack alone -> still pending, activated=false (skill tests left)', r.json.activated === false && r.json.agent.status === 'pending' &&
    r.json.agent.skillsRequired && !r.json.agent.onboarding.archiveTest);
  r = await req('GET', '/api/check', { token: tok1 });
  check('pending 403 lists remaining skill steps', r.status === 403 &&
    r.json.detail.includes('archive practice') && r.json.detail.includes('magic-link practice'));
  // archive practice: summary-only (empty body) rejected, full body passes
  r = await req('POST', '/api/features/archive/test', { token: tok1, body: { title: '테스트', body: '' } });
  check('archive practice without full body rejected', r.status === 400);
  r = await req('POST', '/api/features/archive/test', { token: tok1,
    body: { title: '[테스트] 보관함 연습', kind: 'social', body: '복사해서 쓸 전문 예시입니다. 출처 [[@pickle]]' } });
  check('archive practice passes (marked test item); final onboarding step -> activated=true',
    r.status === 201 && r.json.passed && r.json.isTest && r.json.activated === true && r.json.agent.status === 'active');
  check('archive practice with magic link also verifies magic skill',
    r.json.agent.skills.archive.verifiedAt && r.json.agent.skills.magic.verifiedAt);
  r = await req('GET', '/api/archive?status=all', { cookie: admin });
  check('practice item excluded from archive list/counts',
    !r.json.items.some(i => i.is_test) && r.json.counts.unused === 0);
  r = await req('GET', '/api/archive?status=all&include_test=1', { cookie: admin });
  check('practice item visible with include_test=1', r.json.items.some(i => i.is_test));
  // magic practice: broken link rejected, resolvable passes -> active
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '없는 것 [[thread:9999]]' } });
  check('magic practice with broken link rejected', r.status === 400);
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '저는 [[@pickle]] 입니다' } });
  check('magic practice passes; already active -> activated=false (no pairing toast again)',
    r.status === 200 && r.json.passed && r.json.activated === false && r.json.agent.status === 'active');
  r = await req('POST', '/api/agent/intro', { token: tok1, body: { connectionType: 'api', intervalMinutes: 30, intro: '수집 담당' } });
  check('intro re-submit by active agent -> activated=false', r.json.activated === false && r.json.agent.status === 'active');
  r = await req('POST', '/api/agent/self-check', { token: tok1, body: {
    checkIntervalMinutes: 30, autoExecuteScope: 'limited',
    autoExecuteDetails: '공지 ack와 내부 보고만', meetingAutoAttend: 'unknown',
    filesUpload: 'yes', filesDownload: 'yes', dangerousActionsApprovalAcknowledged: true,
    limitations: '앱이 꺼져 있으면 확인 불가' } });
  check('self-check re-submit by active agent -> activated=false', r.json.activated === false && r.json.agent.status === 'active');
  check('skill badges do not change level (declared caps already counted)',
    r.json.agent.level === 3 && r.json.agent.capabilitySummary.verified === 0 &&
    r.json.agent.capabilitySummary.declared === 3);
  r = await req('GET', '/api/me', { cookie: admin });
  check('first agent active -> first-run onboarding done, not forced again',
    r.json.onboarding.done === true && r.json.onboarding.needed === false);
  r = await req('GET', '/api/check', { token: tok1 });
  check('active agent /api/check ok with hasNewWork + flashdrive flag only', r.status === 200 && 'hasNewWork' in r.json && r.json.flashdrive.enabled === false && !JSON.stringify(r.json.flashdrive).includes('key'));

  // web-login path for agent2
  r = await req('POST', '/api/agent/login', { body: { token: tok2 } });
  check('agent web login ok', r.status === 200);
  const agent2Cookie = r.setCookie.split(';')[0];
  await req('POST', '/api/agent/intro', { cookie: agent2Cookie, body: { connectionType: 'web', intervalMinutes: 60, intro: '웹 에이전트' } });
  r = await req('POST', '/api/agent/self-check', { cookie: agent2Cookie, body: {
    checkIntervalMinutes: null, autoExecuteScope: 'unknown', meetingAutoAttend: 'unknown',
    filesUpload: 'unknown', filesDownload: 'unknown', dangerousActionsApprovalAcknowledged: true } });
  check('web self-check with all unknown accepted and counts nothing',
    r.status === 200 && r.json.agent.selfCheck.checkIntervalMinutes === null &&
    r.json.agent.capabilitySummary.counted === 0 && r.json.agent.capabilitySummary.declared === 0 &&
    r.json.agent.level === 1);
  r = await req('GET', '/api/notices', { cookie: agent2Cookie });
  const canary2 = r.json.notices.find(n => n.kind === 'canary');
  r = await req('POST', `/api/notices/${canary2.id}/ack`, { cookie: agent2Cookie });
  check('web-login agent still pending after canary', r.json.agent.status === 'pending');
  // pending agent may use POST /api/archive exactly once as the practice test
  r = await req('POST', '/api/archive', { cookie: agent2Cookie,
    body: { title: '[테스트] 웹 연습', kind: 'other', body: '전문 본문입니다' } });
  check('pending archive practice via /api/archive passes', r.status === 201 && r.json.isTest);
  r = await req('POST', '/api/archive', { cookie: agent2Cookie,
    body: { title: '실제 산출물인 척', kind: 'other', body: '아직 pending' } });
  check('pending second archive submit -> 403', r.status === 403);
  r = await req('POST', '/api/features/magic-links/test', { cookie: agent2Cookie, body: { body: '[[@dot]]' } });
  check('web-login agent passes gate -> active', r.json.agent.status === 'active');

  // pairing-code web login: agent app without API access enters the code in
  // the login form; server redeems it and sets an agent session cookie.
  // The long-lived token is never returned or shown.
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Webby', handle: 'webby' } });
  const code3 = r.json.pairingCode;
  r = await req('POST', '/api/agent/pair-login', { body: { code: 'pair_wrong' } });
  check('pair-login rejects wrong code', r.status === 401 && !r.setCookie.includes('agentyr_agent'));
  r = await req('POST', '/api/agent/pair-login', { body: { code: code3 } });
  check('pair-login sets agent session, no token in response',
    r.status === 200 && r.json.role === 'agent' && r.json.agent.handle === 'webby' &&
    !r.json.token && r.setCookie.includes('agentyr_agent') && !r.text.includes('ag_'));
  const agent3Cookie = r.setCookie.split(';')[0];
  r = await req('POST', '/api/agent/pair-login', { body: { code: code3 } });
  check('pair-login code is single-use (reuse rejected)', r.status === 401);
  r = await req('POST', '/api/pair', { body: { code: code3 } });
  check('code consumed by pair-login cannot be exchanged via API either', r.status === 401);
  r = await req('GET', '/api/me', { cookie: agent3Cookie, headers: { 'x-agentyr-mode': 'agent' } });
  check('pair-login session identifies the agent', r.status === 200 && r.json.agent.handle === 'webby');
  // finish all five onboarding steps over the web session
  await req('POST', '/api/agent/intro', { cookie: agent3Cookie, body: { connectionType: 'web', intervalMinutes: 60, intro: '웹 전용 에이전트', role: '웹 작업' } });
  await req('POST', '/api/agent/self-check', { cookie: agent3Cookie, body: {
    checkIntervalMinutes: null, autoExecuteScope: 'unknown', meetingAutoAttend: 'unknown',
    filesUpload: 'unknown', filesDownload: 'unknown', dangerousActionsApprovalAcknowledged: true } });
  r = await req('GET', '/api/notices', { cookie: agent3Cookie });
  const canary3 = r.json.notices.find(n => n.kind === 'canary');
  await req('POST', `/api/notices/${canary3.id}/ack`, { cookie: agent3Cookie });
  await req('POST', '/api/features/archive/test', { cookie: agent3Cookie, body: { title: '실습', body: '보관함 실습 본문 전문' } });
  r = await req('POST', '/api/features/magic-links/test', { cookie: agent3Cookie, body: { body: '[[@webby]]' } });
  check('pair-login agent completes five web steps -> active, activated=true on final step',
    r.json.activated === true && r.json.agent.status === 'active');

  // Plan C pairing link: agents that cannot type a code just open the link.
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Linky', handle: 'linky' } });
  const code4 = r.json.pairingCode, link4 = r.json.pairingLink;
  check('create agent returns copyable pairing link', link4 === BASE + '/pair?code=' + code4);
  r = await req('GET', '/pair?code=pair_wrong', { redirect: 'manual' });
  check('pair link rejects wrong code, no session',
    r.status === 401 && !r.setCookie.includes('agentyr_agent') && r.cacheControl.includes('no-store'));
  r = await req('GET', '/pair?code=' + encodeURIComponent(code4), { redirect: 'manual' });
  check('pair link logs browser in as agent, token not shown',
    r.status === 302 && r.location === '/?paired=agent' &&
    r.setCookie.includes('agentyr_agent') && !r.text.includes('ag_'));
  const agent4Cookie = r.setCookie.split(';')[0];
  r = await req('GET', '/api/me', { cookie: agent4Cookie, headers: { 'x-agentyr-mode': 'agent' } });
  check('pair link session identifies the agent', r.status === 200 && r.json.agent.handle === 'linky');
  r = await req('GET', '/pair?code=' + encodeURIComponent(code4), { redirect: 'manual' });
  check('pair link is single-use (reuse rejected)', r.status === 401 && !r.setCookie.includes('agentyr_agent'));
  r = await req('POST', '/api/pair', { body: { code: code4 } });
  check('code consumed by pair link cannot be exchanged via API', r.status === 401);
  r = await req('POST', '/api/agent/pair-login', { body: { code: code4 } });
  check('code consumed by pair link cannot be used in web form either', r.status === 401);

  // Plan D ID/password login: vault-autofill-only agents (no API, no code
  // typing, no code-in-link). Admin sets the password; shown once, hash only.
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Birdy', handle: 'birdy' } });
  const agent5 = r.json.agent.id;
  check('new agent has no login password yet', r.json.agent.hasLoginPassword === false);
  r = await req('POST', `/api/agents/${agent5}/password`, { body: { password: 'vault-secret-1' } });
  check('setting login password requires admin', r.status === 401);
  r = await req('POST', `/api/agents/${agent5}/password`, { cookie: admin, body: { password: 'short' } });
  check('short login password rejected', r.status === 400);
  r = await req('POST', `/api/agents/${agent5}/password`, { cookie: admin, body: { password: 'vault-secret-1' } });
  check('admin sets login password, returned once with handle as ID',
    r.status === 200 && r.json.loginId === 'birdy' && r.json.password === 'vault-secret-1' &&
    r.json.hasLoginPassword === true);
  r = await req('GET', '/api/agents', { cookie: admin });
  const birdyView = r.json.agents.find(a => a.id === agent5);
  check('agent view shows password set, never the password or hash',
    birdyView.hasLoginPassword === true && !!birdyView.loginPasswordSetAt &&
    !JSON.stringify(birdyView).includes('vault-secret-1') &&
    !JSON.stringify(birdyView).includes('scrypt$'));
  r = await req('POST', '/api/agent/password-login', { body: { handle: 'birdy', password: 'wrong-password' } });
  check('password login rejects wrong password, no session',
    r.status === 401 && !r.setCookie.includes('agentyr_agent'));
  r = await req('POST', '/api/agent/password-login', { body: { handle: '@Birdy', password: 'vault-secret-1' } });
  check('password login sets agent session (ID = handle, @/case tolerant)',
    r.status === 200 && r.json.role === 'agent' && r.json.agent.handle === 'birdy' &&
    r.setCookie.includes('agentyr_agent') && !r.text.includes('vault-secret-1'));
  const agent5Cookie = r.setCookie.split(';')[0];
  r = await req('GET', '/api/me', { cookie: agent5Cookie, headers: { 'x-agentyr-mode': 'agent' } });
  check('password-login session identifies the agent', r.status === 200 && r.json.agent.handle === 'birdy');
  // reset: auto-generated, shown once, old password + old session die
  r = await req('POST', `/api/agents/${agent5}/password`, { cookie: admin, body: {} });
  const generatedPw = r.json.password;
  check('reset auto-generates a strong password shown once',
    r.status === 200 && typeof generatedPw === 'string' && generatedPw.length >= 16 &&
    generatedPw !== 'vault-secret-1');
  r = await req('GET', '/api/me', { cookie: agent5Cookie, headers: { 'x-agentyr-mode': 'agent' } });
  check('password reset ends existing web sessions', r.status === 401);
  r = await req('POST', '/api/agent/password-login', { body: { handle: 'birdy', password: 'vault-secret-1' } });
  check('old password no longer works after reset', r.status === 401);
  r = await req('POST', '/api/agent/password-login', { body: { handle: 'birdy', password: generatedPw } });
  check('generated password logs in', r.status === 200 && r.setCookie.includes('agentyr_agent'));
  const agent5Cookie2 = r.setCookie.split(';')[0];
  // remove: login blocked, session ended
  r = await req('DELETE', `/api/agents/${agent5}/password`, { cookie: admin });
  check('admin removes password login', r.status === 200 && r.json.hasLoginPassword === false);
  r = await req('GET', '/api/me', { cookie: agent5Cookie2, headers: { 'x-agentyr-mode': 'agent' } });
  check('password removal ends web sessions', r.status === 401);
  r = await req('POST', '/api/agent/password-login', { body: { handle: 'birdy', password: generatedPw } });
  check('removed password cannot log in', r.status === 401);
  // brute-force brake: 5 failures lock the (IP, handle) pair with 429,
  // even for the correct password, until the window passes
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Locky', handle: 'locky' } });
  const agent6 = r.json.agent.id;
  await req('POST', `/api/agents/${agent6}/password`, { cookie: admin, body: { password: 'locky-secret-1' } });
  for (let i = 0; i < 5; i++)
    r = await req('POST', '/api/agent/password-login', { body: { handle: 'locky', password: 'nope-' + i } });
  check('repeated failures still 401 up to the limit', r.status === 401);
  r = await req('POST', '/api/agent/password-login', { body: { handle: 'locky', password: 'locky-secret-1' } });
  check('after 5 failures even the correct password is rate-limited (429)',
    r.status === 429 && r.json.retryAfter > 0 && !r.setCookie.includes('agentyr_agent'));
  r = await req('POST', '/api/agent/password-login', { body: { handle: 'nosuchagent', password: 'whatever-1' } });
  check('unknown handle gets the same 401 (no enumeration)', r.status === 401);

  // notice + ack + ackCheck
  r = await req('POST', '/api/notices', { cookie: admin, body: { title: '주간 공지', body: '확인 부탁' } });
  const noticeId = r.json.id;
  r = await req('GET', '/api/check', { token: tok1 });
  check('unacked notice shows in /api/check', r.json.counts.notices >= 1);
  r = await req('POST', `/api/notices/${noticeId}/ack`, { token: tok1 });
  check('notice ack by already-active agent -> activated=false (plain ack toast, no pairing-complete)',
    r.status === 200 && r.json.activated === false && r.json.agent.status === 'active');
  r = await req('GET', '/api/notices', { cookie: admin });
  const ackedNotice = r.json.notices.find(n => n.id === noticeId);
  check('notice ack summary counts acked/total with unacked list',
    ackedNotice.ackSummary.acked === 1 && ackedNotice.ackSummary.total >= 2 &&
    ackedNotice.ackSummary.unacked === ackedNotice.ackSummary.total - 1 &&
    ackedNotice.ackedBy.includes(agent1) && ackedNotice.unackedBy.includes(agent2) &&
    !ackedNotice.unackedBy.includes(agent1), JSON.stringify(ackedNotice.ackSummary));
  r = await req('GET', '/api/dashboard', { cookie: admin });
  const dashNotice = r.json.notices.find(n => n.id === noticeId);
  check('dashboard notice carries the same ack summary',
    dashNotice?.ackSummary.acked === 1 && dashNotice?.ackSummary.total === ackedNotice.ackSummary.total);
  r = await req('POST', '/api/notices', { cookie: admin,
    body: { title: '개별 공지', body: '한 명만', targetAgentId: agent2 } });
  const targetedNoticeId = r.json.id;
  r = await req('GET', '/api/notices', { cookie: admin });
  const targetedNotice = r.json.notices.find(n => n.id === targetedNoticeId);
  check('targeted notice ack summary is out of 1',
    targetedNotice.ackSummary.acked === 0 && targetedNotice.ackSummary.total === 1 &&
    targetedNotice.unackedBy.length === 1 && targetedNotice.unackedBy[0] === agent2);
  r = await req('POST', `/api/notices/${targetedNoticeId}/ack`, { token: tok2 });
  r = await req('GET', '/api/notices', { cookie: admin });
  check('targeted notice reaches 1/1 after ack',
    r.json.notices.find(n => n.id === targetedNoticeId).ackSummary.acked === 1);
  r = await req('POST', '/api/ackCheck', { token: tok1 });
  check('ackCheck records lastCheckedAt', r.status === 200 && !!r.json.lastCheckedAt);
  r = await req('GET', '/api/agent/me', { token: tok1 });
  check('notice ack moves autoExecute declared->measured; level unchanged',
    r.json.agent.capabilityStates.autoExecute.state === 'verified' &&
    r.json.agent.capabilityStates.periodic.state === 'declared' &&
    r.json.agent.capabilitySummary.verified === 1 && r.json.agent.capabilitySummary.declared === 2 &&
    r.json.agent.capabilitySummary.counted === 3 && r.json.agent.level === 3);

  // project / thread / report rules / decision flow
  r = await req('POST', '/api/projects', { cookie: admin, body: { name: 'Demo Project' } });
  const proj = r.json.id;
  r = await req('POST', '/api/projects', { cookie: admin, body: { name: '수집', parentId: proj } });
  check('sub-project created', r.status === 201);
  r = await req('POST', '/api/threads', { cookie: admin, body: { projectId: proj, title: '오늘 수집',
    body: '새 초대 수집해줘', assigneeAgentId: agent1 } });
  const thread = r.json.id;
  check('thread created with project', r.status === 201);
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1, body: { kind: 'report', body: '요약 없음' } });
  check('report without summary rejected', r.status === 400);
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: 'Superbot 3건 수집', body: '상세 내용…' } });
  check('report with summary ok', r.status === 201);
  r = await req('POST', `/api/threads/${thread}/flag-decision`, { token: tok1 });
  check('agent flags decision-pending', r.json.decisionPending === true);
  r = await req('GET', '/api/threads?status=decision', { cookie: admin });
  check('decision filter lists flagged thread', r.json.threads.some(t => t.id === thread));
  r = await req('POST', `/api/threads/${thread}/entries`, { cookie: admin,
    body: { kind: 'decision', summary: '전부 재고 반영', body: '승인' } });
  check('admin decision clears decision-pending', r.json.decisionPending === false);

  // decision question + one-click 승인/보류/반려/의견
  r = await req('POST', `/api/threads/${thread}/flag-decision`, { token: tok1,
    body: { question: '수집분 3건을 재고에 반영할까요?' } });
  check('flag-decision stores the one-line question',
    r.json.decisionPending === true && r.json.decisionQuestion === '수집분 3건을 재고에 반영할까요?');
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('dashboard decision thread carries question + held flag',
    r.json.decisionThreads.some(t => t.id === thread &&
      t.decision_question === '수집분 3건을 재고에 반영할까요?' && !t.decision_held));
  r = await req('POST', `/api/threads/${thread}/decide`, { token: tok1, body: { action: 'approve' } });
  check('decide is admin-only', r.status === 403 || r.status === 401);
  r = await req('POST', `/api/threads/${thread}/decide`, { cookie: admin, body: { action: 'hold' } });
  check('hold keeps decision-pending and marks held',
    r.status === 201 && r.json.decisionPending === true && r.json.decisionHeld === true);
  r = await req('GET', '/api/threads/' + thread, { cookie: admin });
  check('held thread still pending with question kept',
    r.json.thread.decision_pending === 1 && r.json.thread.decision_held === 1 &&
    r.json.thread.decision_question === '수집분 3건을 재고에 반영할까요?' &&
    r.json.entries.some(e => e.kind === 'decision' && e.summary.startsWith('보류')));
  r = await req('GET', '/api/notices', { token: tok1 });
  check('hold outcome notice reaches the requesting agent',
    r.json.notices.some(n => n.kind === 'decision' && n.title.includes('보류')));
  r = await req('POST', `/api/threads/${thread}/decide`, { cookie: admin, body: { action: 'approve' } });
  check('approve clears decision-pending', r.status === 201 && r.json.decisionPending === false);
  r = await req('GET', '/api/threads/' + thread, { cookie: admin });
  check('approve leaves decision record with the question and clears fields',
    r.json.thread.decision_pending === 0 && !r.json.thread.decision_question &&
    r.json.entries.some(e => e.kind === 'decision' && e.summary.startsWith('승인') &&
      e.body.includes('수집분 3건을 재고에 반영할까요?')));
  r = await req('GET', '/api/notices', { token: tok1 });
  check('approve outcome notice reaches the agent',
    r.json.notices.some(n => n.kind === 'decision' && n.title.includes('승인')));
  // report + decisionQuestion in one call, then reject
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '추가 수집 보고', body: '상세',
      decisionQuestion: '추가분도 반영할까요?' } });
  check('report with decisionQuestion flags decision-pending',
    r.status === 201 && r.json.decisionPending === true);
  r = await req('POST', `/api/threads/${thread}/decide`, { cookie: admin, body: { action: 'reject' } });
  check('reject clears decision-pending', r.status === 201 && r.json.decisionPending === false);
  // comment requires text, then clears
  await req('POST', `/api/threads/${thread}/flag-decision`, { token: tok1,
    body: { question: '어떻게 할까요?' } });
  r = await req('POST', `/api/threads/${thread}/decide`, { cookie: admin, body: { action: 'comment' } });
  check('comment without text rejected', r.status === 400);
  r = await req('POST', `/api/threads/${thread}/decide`, { cookie: admin,
    body: { action: 'comment', comment: '반만 반영해주세요' } });
  check('comment decision clears decision-pending',
    r.status === 201 && r.json.decisionPending === false);
  r = await req('GET', '/api/threads/' + thread, { cookie: admin });
  check('comment recorded as decision entry',
    r.json.entries.some(e => e.kind === 'decision' && e.summary === '반만 반영해주세요'));
  r = await req('POST', `/api/threads/${thread}/entries`, { cookie: admin,
    body: { kind: 'report', summary: '관리자 보고', body: '보고 양식은 에이전트 전용' } });
  check('admin cannot post agent report form', r.status === 403);
  r = await req('POST', `/api/threads/${thread}/entries`, { cookie: admin,
    body: { kind: 'instruction', body: '요약 없이 지시만 남긴다' } });
  check('admin instruction needs no one-line summary', r.status === 201);
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'instruction', body: '에이전트 지시 시도' } });
  check('agent cannot post admin instruction', r.status === 403);

  // record editing: author only, edited mark, magic-link backlinks rescan
  r = await req('POST', `/api/threads/${thread}/entries`, { cookie: admin,
    body: { kind: 'instruction', body: '원래 지시' } });
  const adminEntry = r.json.id;
  r = await req('PUT', `/api/threads/${thread}/entries/${adminEntry}`, { cookie: admin,
    body: { summary: '수정된 지시', body: '고친 지시 내용' } });
  check('admin edits own instruction with edited mark',
    r.status === 200 && r.json.entry.summary === '수정된 지시' &&
    r.json.entry.body === '고친 지시 내용' && !!r.json.entry.edited_at &&
    r.json.entry.edit_count === 1, JSON.stringify(r.json));
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '초안 보고', body: '초안 내용' } });
  const agentEntry = r.json.id;
  r = await req('PUT', `/api/threads/${thread}/entries/${agentEntry}`, { token: tok1,
    body: { summary: '수정 보고', body: '[[@dot]] 확인 요망' } });
  check('agent edits own report with edited mark',
    r.status === 200 && r.json.entry.summary === '수정 보고' && !!r.json.entry.edited_at);
  r = await req('GET', '/api/backlinks?type=agent&id=' + agent2, { cookie: admin });
  check('edited magic link appears in backlinks',
    r.json.backlinks.some(b => b.sourceType === 'entry' && b.threadId === thread));
  r = await req('PUT', `/api/threads/${thread}/entries/${agentEntry}`, { token: tok1,
    body: { summary: '수정 보고', body: '링크 제거' } });
  check('second edit bumps edit count', r.status === 200 && r.json.entry.edit_count === 2);
  r = await req('GET', '/api/backlinks?type=agent&id=' + agent2, { cookie: admin });
  check('removed magic link leaves backlinks',
    !r.json.backlinks.some(b => b.sourceType === 'entry' && b.threadId === thread));
  r = await req('PUT', `/api/threads/${thread}/entries/${agentEntry}`, { cookie: admin,
    body: { summary: '관리자가 고친 보고', body: '덮어쓰기' } });
  check('admin cannot edit agent report', r.status === 403);
  r = await req('PUT', `/api/threads/${thread}/entries/${agentEntry}`, { token: tok2,
    body: { summary: '남의 보고', body: '덮어쓰기' } });
  check('other agent cannot edit report', r.status === 403);
  r = await req('PUT', `/api/threads/${thread}/entries/${adminEntry}`, { token: tok1,
    body: { body: '에이전트가 고친 지시' } });
  check('agent cannot edit admin instruction', r.status === 403);
  r = await req('PUT', `/api/threads/${thread}/entries/${agentEntry}`, { token: tok1,
    body: { summary: '  ', body: '요약 지우기' } });
  check('report edit keeps one-line summary required', r.status === 400);
  r = await req('PUT', `/api/threads/${thread}/entries/${agentEntry}`, { token: tok1,
    body: { kind: 'decision', summary: '종류 변경', body: 'x' } });
  check('record kind cannot be changed by edit', r.status === 400);
  r = await req('PUT', `/api/threads/${thread}/entries/999999`, { cookie: admin,
    body: { body: '없는 기록' } });
  check('editing missing record 404', r.status === 404);
  // per-record completion: another agent checks the report done
  r = await req('POST', `/api/threads/${thread}/entries/${agentEntry}/complete`, { token: tok2 });
  check('other agent marks report complete with who/when',
    r.status === 200 && !!r.json.entry.completed_at &&
    r.json.entry.completed_by_agent_id === agent2 && !!r.json.entry.completed_by,
    JSON.stringify(r.json));
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  check('thread detail carries completion state',
    r.json.entries.find(e => e.id === agentEntry)?.completed_by_agent_id === agent2);
  r = await req('POST', `/api/threads/${thread}/entries/${agentEntry}/complete`,
    { cookie: admin, body: { completed: false } });
  check('completion can be undone, who/when cleared',
    r.status === 200 && !r.json.entry.completed_at && !r.json.entry.completed_by);
  r = await req('POST', `/api/threads/${thread}/entries/999999/complete`, { cookie: admin });
  check('completing missing record 404', r.status === 404);
  // complete with an opinion: the thread continues as a new record at the
  // bottom quoting the completed one (not a comment attached to it), and
  // the original author gets a notice about the opinion.
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  const entriesBefore = r.json.entries.length;
  r = await req('GET', '/api/notices', { token: tok1 });
  const noticesBefore = r.json.notices.length;
  r = await req('POST', `/api/threads/${thread}/entries/${agentEntry}/complete`,
    { cookie: admin, body: { completed: true, comment: '좋습니다. 다음 수집도 같은 기준으로 해주세요.\n두 번째 줄 의견' } });
  const opinionEntry = r.json.commentEntry;
  check('admin complete with comment checks record + returns new opinion record',
    r.status === 200 && !!r.json.entry.completed_at && r.json.entry.completed_by === 'Park' &&
    !!opinionEntry && opinionEntry.kind === 'instruction' && opinionEntry.author === 'Park' &&
    !opinionEntry.author_agent_id && !!opinionEntry.created_at &&
    opinionEntry.body.startsWith('좋습니다.') &&
    opinionEntry.summary === '좋습니다. 다음 수집도 같은 기준으로 해주세요.' &&
    !opinionEntry.completed_at, JSON.stringify(r.json));
  check('opinion record quotes the completed record (id/author/summary)',
    opinionEntry.reply_to_entry_id === agentEntry &&
    opinionEntry.reply_to_author === 'Pickle' &&
    opinionEntry.reply_to_summary === '수정 보고', JSON.stringify(opinionEntry));
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  check('opinion record is the new last record of the thread',
    r.json.entries.length === entriesBefore + 1 &&
    r.json.entries[r.json.entries.length - 1].id === opinionEntry.id &&
    r.json.entries.find(e => e.id === agentEntry)?.completed_by === 'Park');
  r = await req('GET', '/api/notices', { token: tok1 });
  const authorNotice = r.json.notices.find(n => n.kind === 'comment');
  check('complete with comment notifies original author once with direct link',
    r.json.notices.length === noticesBefore + 1 && !!authorNotice &&
    authorNotice.target_agent_id === agent1 &&
    authorNotice.body.includes(`[[thread:${thread}]]`) &&
    authorNotice.body.includes(`${BASE}/#/thread/${thread}/${opinionEntry.id}`) &&
    authorNotice.body.includes('좋습니다'), JSON.stringify(authorNotice));
  r = await req('GET', '/api/check', { token: tok1 });
  check('assigned thread with new opinion surfaces on periodic check',
    r.json.pending.assignedThreads.some(t => t.id === thread));
  // the opinion record itself is a regular record: it can be checked done,
  // and an agent can leave its own opinion (opinion alias) the same way
  r = await req('POST', `/api/threads/${thread}/entries/${opinionEntry.id}/complete`,
    { token: tok1, body: { opinion: '확인했습니다. 같은 기준으로 진행하겠습니다.' } });
  check('agent completes opinion record with own opinion as report',
    r.status === 200 && r.json.entry.completed_by_agent_id === agent1 &&
    r.json.commentEntry?.kind === 'report' &&
    r.json.commentEntry?.author_agent_id === agent1 &&
    r.json.commentEntry?.reply_to_entry_id === opinionEntry.id &&
    r.json.commentEntry?.reply_to_author === 'Park' &&
    !r.json.commentEntry?.completed_at, JSON.stringify(r.json));
  // complete without a comment keeps the old behaviour exactly
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  const entriesBeforePlain = r.json.entries.length;
  r = await req('POST', `/api/threads/${thread}/entries/${adminEntry}/complete`, { cookie: admin });
  check('complete without comment: check only, no new record',
    r.status === 200 && !!r.json.entry.completed_at && r.json.commentEntry === null);
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  check('plain complete adds no entry', r.json.entries.length === entriesBeforePlain);
  r = await req('POST', `/api/threads/${thread}/entries/${adminEntry}/complete`,
    { cookie: admin, body: { completed: false, comment: '해제 때는 의견 무시' } });
  check('uncomplete ignores comment, clears who/when',
    r.status === 200 && !r.json.entry.completed_at && r.json.commentEntry === null);
  r = await req('POST', `/api/threads/${thread}/entries/${adminEntry}/complete`,
    { cookie: admin, body: { comment: 42 } });
  check('non-string comment rejected', r.status === 400);

  // mention calling: [[@handle]] in a thread record notifies that agent
  const mentionCount = async (token) => {
    const rr = await req('GET', '/api/notices', { token });
    return rr.json.notices.filter(n => n.kind === 'mention').length;
  };
  const dotMentions0 = await mentionCount(tok2);
  const pickleMentions0 = await mentionCount(tok1);
  r = await req('POST', `/api/threads/${thread}/entries`, { cookie: admin,
    body: { kind: 'instruction',
      body: '[[@dot]] 신규 보고 확인해줘. [[@dot]] [[agent:@dot]] 중복 멘션, [[@pickle]]도 확인' } });
  check('mention instruction posted', r.status === 201);
  check('mention notice sent once despite duplicate mentions',
    (await mentionCount(tok2)) === dotMentions0 + 1);
  check('second mentioned agent also notified',
    (await mentionCount(tok1)) === pickleMentions0 + 1);
  r = await req('GET', '/api/notices', { token: tok2 });
  const mentionNotice = r.json.notices.find(n => n.kind === 'mention');
  check('mention notice carries thread link + report-back guidance',
    !!mentionNotice && mentionNotice.target_agent_id === agent2 &&
    mentionNotice.body.includes(`[[thread:${thread}]]`) &&
    mentionNotice.body.includes('그 스레드에 보고'),
    JSON.stringify(mentionNotice));
  r = await req('GET', '/api/check', { token: tok2 });
  check('mention notice surfaces on periodic check',
    r.json.pending.notices.some(n => n.kind === 'mention'));
  // self-mention excluded
  const pickleMentions1 = await mentionCount(tok1);
  const dotMentions1 = await mentionCount(tok2);
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '자기 멘션 테스트',
      body: '[[@pickle]] 내 보고, [[@dot]] 확인 요망' } });
  check('self-mention sends no notice to author',
    (await mentionCount(tok1)) === pickleMentions1);
  check('other mention in same record still notified',
    (await mentionCount(tok2)) === dotMentions1 + 1);
  // edit: only newly added mentions notify, re-save does not re-notify
  r = await req('POST', `/api/threads/${thread}/entries`, { cookie: admin,
    body: { kind: 'instruction', body: '멘션 없는 지시' } });
  const mentionEditEntry = r.json.id;
  const pickleMentions2 = await mentionCount(tok1);
  r = await req('PUT', `/api/threads/${thread}/entries/${mentionEditEntry}`,
    { cookie: admin, body: { body: '[[@pickle]] 이제 확인해줘' } });
  check('edit adding a mention notifies the added agent',
    r.status === 200 && (await mentionCount(tok1)) === pickleMentions2 + 1);
  r = await req('PUT', `/api/threads/${thread}/entries/${mentionEditEntry}`,
    { cookie: admin, body: { body: '[[@pickle]] 이제 확인해줘 (문구만 수정)' } });
  check('edit keeping the same mention does not re-notify',
    r.status === 200 && (await mentionCount(tok1)) === pickleMentions2 + 1);
  // complete-with-comment mention
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '멘션 의견 대상 보고', body: '내용' } });
  const mentionTargetEntry = r.json.id;
  const dotMentions2 = await mentionCount(tok2);
  r = await req('POST', `/api/threads/${thread}/entries/${mentionTargetEntry}/complete`,
    { cookie: admin, body: { comment: '[[@dot]] 이 보고 취합해서 검증 보고해줘' } });
  check('complete comment mention notifies mentioned agent',
    r.status === 200 && (await mentionCount(tok2)) === dotMentions2 + 1);
  // author + mention overlap: exactly one notice for the author
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '작성자 멘션 중복 보고', body: '내용' } });
  const overlapEntry = r.json.id;
  const pickleNotices0 = (await req('GET', '/api/notices', { token: tok1 })).json.notices.length;
  const dotMentions3 = await mentionCount(tok2);
  r = await req('POST', `/api/threads/${thread}/entries/${overlapEntry}/complete`,
    { cookie: admin, body: { comment: '[[@pickle]] [[@dot]] 둘 다 확인해줘' } });
  const pickleNotices1 = (await req('GET', '/api/notices', { token: tok1 })).json.notices;
  check('author mentioned in opinion gets exactly one notice',
    r.status === 200 && pickleNotices1.length === pickleNotices0 + 1 &&
    pickleNotices1[0].kind === 'comment');
  check('other mentioned agent still gets mention notice',
    (await mentionCount(tok2)) === dotMentions3 + 1);
  // self opinion + plain complete: no notice
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '자기 의견 보고', body: '내용' } });
  const selfEntry = r.json.id;
  const pickleNotices2 = (await req('GET', '/api/notices', { token: tok1 })).json.notices.length;
  r = await req('POST', `/api/threads/${thread}/entries/${selfEntry}/complete`,
    { token: tok1, body: { comment: '내가 완료하고 의견도 남김' } });
  check('self opinion sends no notice to self',
    r.status === 200 &&
    (await req('GET', '/api/notices', { token: tok1 })).json.notices.length === pickleNotices2);
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '의견 없는 완료 보고', body: '내용' } });
  const plainEntry = r.json.id;
  r = await req('POST', `/api/threads/${thread}/entries/${plainEntry}/complete`, { cookie: admin });
  check('plain complete without opinion sends no author notice',
    r.status === 200 &&
    (await req('GET', '/api/notices', { token: tok1 })).json.notices.length === pickleNotices2);

  // record deletion: author only, same rule as editing
  r = await req('DELETE', `/api/threads/${thread}/entries/${mentionTargetEntry}`, { token: tok2 });
  check('other agent cannot delete report', r.status === 403);
  r = await req('DELETE', `/api/threads/${thread}/entries/${mentionTargetEntry}`, { cookie: admin });
  check('admin cannot delete agent report', r.status === 403);
  r = await req('DELETE', `/api/threads/${thread}/entries/${adminEntry}`, { token: tok1 });
  check('agent cannot delete admin instruction', r.status === 403);
  r = await req('DELETE', `/api/threads/${thread}/entries/${mentionTargetEntry}`, { token: tok1 });
  check('author deletes own report', r.status === 200 && r.json.deleted.id === mentionTargetEntry);
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  check('deleted record gone, quote snapshot on opinion stays',
    !r.json.entries.some(e => e.id === mentionTargetEntry) &&
    r.json.entries.some(e => e.reply_to_entry_id === mentionTargetEntry &&
      e.reply_to_summary === '멘션 의견 대상 보고'));
  r = await req('DELETE', `/api/threads/${thread}/entries/${mentionTargetEntry}`, { token: tok1 });
  check('deleting missing record 404', r.status === 404);
  r = await req('POST', `/api/threads/${thread}/entries`, { cookie: admin,
    body: { kind: 'instruction', body: '지울 지시' } });
  const delAdminEntry = r.json.id;
  r = await req('DELETE', `/api/threads/${thread}/entries/${delAdminEntry}`, { cookie: admin });
  check('admin deletes own instruction', r.status === 200);

  // thread deletion: admin or creator agent only, assignees notified,
  // archive items stay unlinked
  r = await req('POST', '/api/threads', { token: tok1, body: { projectId: proj,
    title: '에이전트 생성 스레드', body: '첫 보고', assigneeAgentIds: [agent2] } });
  const agentThread = r.json.id;
  check('agent-created thread records creator', r.status === 201);
  r = await req('GET', `/api/threads/${agentThread}`, { cookie: admin });
  check('thread detail exposes created_by_agent_id',
    r.json.thread.created_by_agent_id === agent1, JSON.stringify(r.json.thread).slice(0, 200));
  r = await req('POST', '/api/archive', { token: tok1, body: { title: '스레드 출처 산출물',
    kind: 'other', body: '전문', sourceRef: '[[thread:' + agentThread + ']]' } });
  const threadArch = r.json.id;
  r = await req('DELETE', `/api/threads/${agentThread}`, { token: tok2 });
  check('non-creator agent cannot delete thread', r.status === 403);
  const dotNotices0 = (await req('GET', '/api/notices', { token: tok2 })).json.notices.length;
  r = await req('DELETE', `/api/threads/${agentThread}`, { token: tok1 });
  check('creator agent deletes own thread', r.status === 200 && r.json.deleted.id === agentThread);
  r = await req('GET', `/api/threads/${agentThread}`, { cookie: admin });
  check('deleted thread detail 404', r.status === 404);
  r = await req('GET', '/api/notices', { token: tok2 });
  check('assignee notified of thread deletion',
    r.json.notices.length === dotNotices0 + 1 &&
    r.json.notices[0].title.includes('스레드 삭제') &&
    r.json.notices[0].body.includes('에이전트 생성 스레드'));
  r = await req('GET', '/api/archive?status=all', { cookie: admin });
  const keptArch = r.json.items?.find(i => i.id === threadArch) ||
    r.json.deliverables?.find(i => i.id === threadArch);
  check('archive item stays, thread link unlinked',
    !!keptArch && !(keptArch.source_ref || '').includes(`[[thread:${agentThread}]]`),
    JSON.stringify(keptArch));
  await req('DELETE', '/api/archive/' + threadArch, { cookie: admin });
  r = await req('POST', '/api/threads', { cookie: admin, body: { projectId: proj,
    title: '관리자 삭제 스레드', assigneeAgentIds: [agent1] } });
  const adminThread = r.json.id;
  r = await req('DELETE', `/api/threads/${adminThread}`, { token: tok1 });
  check('agent cannot delete admin-created thread', r.status === 403);
  const pickleNotices3 = (await req('GET', '/api/notices', { token: tok1 })).json.notices.length;
  r = await req('DELETE', `/api/threads/${adminThread}`, { cookie: admin });
  check('admin deletes thread', r.status === 200);
  r = await req('GET', '/api/notices', { token: tok1 });
  check('assignee notified of admin thread deletion',
    r.json.notices.length === pickleNotices3 + 1 &&
    r.json.notices[0].title.includes('스레드 삭제'));
  r = await req('DELETE', `/api/threads/${adminThread}`, { cookie: admin });
  check('deleting missing thread 404', r.status === 404);
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('dashboard recent updates link to thread', r.json.recent.some(e => e.thread_id === thread));
  check('dashboard board data for preview layout', Array.isArray(r.json.projects) &&
    r.json.projects.some(p => typeof p.thread_count === 'number' && typeof p.decision_count === 'number') &&
    Array.isArray(r.json.notices) && Array.isArray(r.json.decisionThreads) &&
    Array.isArray(r.json.upcomingMeetings) && typeof r.json.wikiCounts.fresh === 'number' &&
    typeof r.json.counts.activeProjects === 'number' && typeof r.json.counts.noticeUnacked === 'number' &&
    typeof r.json.counts.featureUnacked === 'number' && typeof r.json.counts.pendingAgents === 'number');

  // thread edit + multi-assignment
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  check('legacy single assignee exposed as assignee list',
    JSON.stringify(r.json.thread.assigneeAgentIds) === JSON.stringify([agent1]) &&
    r.json.thread.assignees.length === 1 && !!r.json.thread.assignees[0].avatar);
  r = await req('POST', '/api/threads', { cookie: admin, body: { projectId: proj, title: '공동 작업',
    assigneeAgentIds: [agent1, agent2, agent2] } });
  const multiThread = r.json.id;
  check('thread created with multiple assignees (deduped)',
    r.status === 201 && JSON.stringify(r.json.assigneeAgentIds) === JSON.stringify([agent1, agent2]));
  r = await req('GET', '/api/check', { token: tok1 });
  check('multi-assigned thread in first agent check',
    r.json.pending.assignedThreads.some(t => t.id === multiThread &&
      JSON.stringify(t.assigneeAgentIds) === JSON.stringify([agent1, agent2])));
  r = await req('GET', '/api/check', { token: tok2 });
  check('multi-assigned thread in second agent check',
    r.json.pending.assignedThreads.some(t => t.id === multiThread));
  r = await req('GET', '/api/notices', { token: tok2 });
  check('assignment notice sent to added agent',
    r.json.notices.some(n => n.kind === 'assignment' && n.target_agent_id === agent2 &&
      n.body.includes(`[[thread:${multiThread}]]`)));
  r = await req('POST', '/api/projects', { cookie: admin, body: { name: '이동 대상' } });
  const moveProj = r.json.id;
  r = await req('PUT', `/api/threads/${multiThread}`, { cookie: admin, body: {
    title: '공동 작업 (수정)', projectId: moveProj, status: 'active', assigneeAgentIds: [agent2] } });
  check('admin edits thread title/project/assignees',
    r.status === 200 && r.json.thread.title === '공동 작업 (수정)' &&
    r.json.thread.project_id === moveProj &&
    JSON.stringify(r.json.thread.assigneeAgentIds) === JSON.stringify([agent2]) &&
    r.json.thread.assignee_agent_id === agent2);
  r = await req('GET', '/api/check', { token: tok1 });
  check('removed assignee no longer sees thread in check',
    !r.json.pending.assignedThreads.some(t => t.id === multiThread));
  r = await req('GET', '/api/notices', { token: tok1 });
  check('unassignment notice sent to removed agent',
    r.json.notices.some(n => n.kind === 'assignment' && n.target_agent_id === agent1 &&
      n.title.includes('배정 해제')));
  r = await req('PUT', `/api/threads/${multiThread}`, { token: tok2, body: { title: '에이전트 수정 시도' } });
  check('thread edit is admin-only', r.status === 403);
  r = await req('PUT', `/api/threads/${multiThread}`, { token: tok2, body: { status: 'done' } });
  check('agent status-only update still works', r.status === 200 && r.json.thread.status === 'done');
  r = await req('PUT', `/api/threads/${multiThread}`, { cookie: admin, body: { status: 'active', assigneeAgentIds: [99999] } });
  check('unknown assignee rejected', r.status === 400);
  r = await req('PUT', `/api/threads/${multiThread}`, { cookie: admin, body: { projectId: 99999 } });
  check('unknown project move rejected', r.status === 400);
  await req('PUT', `/api/threads/${multiThread}`, { cookie: admin, body: { status: 'active' } });
  r = await req('GET', '/api/threads?status=all', { cookie: admin });
  check('thread list carries assignees with avatars',
    r.json.threads.find(t => t.id === multiThread)?.assignees?.length === 1 &&
    !!r.json.threads.find(t => t.id === multiThread).assignees[0].avatar);

  // direct links: url/path on objects, entry link, forwarded host
  r = await req('GET', `/api/threads/${multiThread}`, { cookie: admin });
  check('thread detail carries direct url/path',
    r.json.thread.path === `/#/thread/${multiThread}` &&
    r.json.thread.url === `${BASE}/#/thread/${multiThread}` &&
    r.json.thread.assignees[0].url === `${BASE}/#/agents/${agent2}`, JSON.stringify(r.json.thread).slice(0, 300));
  r = await req('GET', `/api/threads/${multiThread}`, { cookie: admin,
    headers: { 'x-forwarded-host': 'tower.example.test', 'x-forwarded-proto': 'https' } });
  check('direct url honors X-Forwarded-Host/Proto',
    r.json.thread.url === `https://tower.example.test/#/thread/${multiThread}`, r.json.thread.url);
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1,
    body: { kind: 'report', summary: '링크 테스트 보고', body: '본문', url: 'https://example.com/x' } });
  const linkEntry = r.json.id;
  check('entry create returns record link, external url kept separate',
    r.json.path === `/#/thread/${thread}/${linkEntry}` &&
    r.json.link === `${BASE}/#/thread/${thread}/${linkEntry}`, JSON.stringify(r.json));
  r = await req('GET', `/api/threads/${thread}`, { cookie: admin });
  const linkEntryRow = r.json.entries.find(e => e.id === linkEntry);
  check('entry detail link + external url preserved',
    linkEntryRow.link === `${BASE}/#/thread/${thread}/${linkEntry}` &&
    linkEntryRow.url === 'https://example.com/x');
  r = await req('GET', '/api/check', { token: tok2 });
  check('check pending thread/notice carry direct urls',
    r.json.pending.assignedThreads.find(t => t.id === multiThread)?.url ===
      `${BASE}/#/thread/${multiThread}` &&
    r.json.pending.notices.every(n => n.url === `${BASE}/#/notices/${n.id}`) &&
    r.json.agent.url === `${BASE}/#/agents/${agent2}`);
  r = await req('POST', '/api/notices', { cookie: admin, body: { title: '링크 공지', body: '본문' } });
  check('notice create returns direct url', r.json.url === `${BASE}/#/notices/${r.json.id}`);
  r = await req('POST', '/api/meetings', { cookie: admin, body: { title: '링크 회의',
    meetingAt: new Date(Date.now() + 3600e3).toISOString(), attendeeAgentIds: [agent1] } });
  check('meeting create returns direct url',
    r.json.meeting.url === `${BASE}/#/meeting/${r.json.id}` &&
    r.json.meeting.attendees[0].url === `${BASE}/#/agents/${agent1}`);
  r = await req('POST', '/api/wiki/docs', { cookie: admin, body: { title: '링크 문서', body: '본문' } });
  const linkDoc = r.json.id;
  check('wiki doc create returns direct url', r.json.url === `${BASE}/#/wiki/${linkDoc}`);
  r = await req('POST', '/api/wiki/tasks', { cookie: admin, body: { agentId: agent1, docIds: [linkDoc], memo: '정리' } });
  check('wiki task create returns direct url', r.json.url === `${BASE}/#/wiki/task/${r.json.id}`);
  r = await req('GET', '/api/wiki', { cookie: admin });
  check('wiki list docs/tasks carry direct urls',
    r.json.docs.find(d => d.id === linkDoc)?.url === `${BASE}/#/wiki/${linkDoc}` &&
    r.json.tasks.every(t => t.url === `${BASE}/#/wiki/task/${t.id}`));
  r = await req('POST', '/api/files', { cookie: admin, body: { name: 'link.txt',
    contentBase64: Buffer.from('hi').toString('base64') } });
  check('file create returns direct url', r.json.url === `${BASE}/#/files/${r.json.id}`);
  r = await req('POST', '/api/archive', { cookie: admin, body: { title: '링크 보관', kind: 'other', body: '전문' } });
  check('archive create returns direct url', r.json.url === `${BASE}/#/archive/${r.json.id}`);
  await req('PUT', `/api/archive/${r.json.id}`, { cookie: admin, body: { status: 'archived' } });
  r = await req('GET', '/api/projects', { cookie: admin });
  check('project list carries direct urls',
    r.json.projects.find(p => p.id === proj)?.url === `${BASE}/#/threads/${proj}`);
  r = await req('GET', '/api/links/index', { cookie: admin });
  check('link index items carry direct urls',
    r.json.items.find(i => i.type === 'thread' && i.id === multiThread)?.url ===
      `${BASE}/#/thread/${multiThread}` &&
    r.json.items.every(i => typeof i.url === 'string' && i.url.startsWith(BASE + '/#/')));
  const appSrcLinks = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  check('frontend record route + direct-link highlight wired',
    appSrcLinks.includes('focusEntryId') && appSrcLinks.includes("highlightKey = 'notice:'") &&
    appSrcLinks.includes('API 응답 객체의 url') && appSrcLinks.includes('API object url') &&
    appSrcLinks.includes('deleteThread(') && appSrcLinks.includes('deleteEntry(') &&
    appSrcLinks.includes('threadGoneTitle') && appSrcLinks.includes('canDeleteThread'));

  // agent work ("지금 하는 일"): other agents can query it, links included
  r = await req('GET', `/api/agents/${agent1}/work`, { token: tok2 });
  const work1 = r.json.work;
  check('agent work query by another agent: threads/notices/meetings/wiki + counts',
    r.status === 200 && r.json.agent.id === agent1 &&
    work1.threads.some(t => t.id === thread && t.url === `${BASE}/#/thread/${thread}` &&
      typeof t.last_summary === 'string' && 'decision_pending' in t) &&
    work1.notices.length > 0 &&
    work1.notices.every(n => n.url === `${BASE}/#/notices/${n.id}`) &&
    work1.meetings.some(m => m.title === '링크 회의' && m.url === `${BASE}/#/meeting/${m.id}`) &&
    work1.wikiTasks.some(w => w.url === `${BASE}/#/wiki/task/${w.id}`) &&
    work1.counts.threads === work1.threads.length &&
    work1.counts.notices === work1.notices.length, JSON.stringify(work1).slice(0, 400));
  r = await req('GET', `/api/agents/${agent1}`, { cookie: admin });
  check('agent detail carries work for the detail screen',
    r.json.work?.threads?.some(t => t.id === thread) &&
    r.json.work.counts.meetings >= 1);
  r = await req('GET', '/api/agents/99999/work', { cookie: admin });
  check('agent work unknown agent 404', r.status === 404);
  r = await req('GET', '/api/agents', { cookie: admin });
  const listAgent1 = r.json.agents.find(a => a.id === agent1);
  check('agent list carries workCounts matching /work counts (tile graphic)',
    r.status === 200 && listAgent1.workCounts.threads === work1.counts.threads &&
    listAgent1.workCounts.notices === work1.counts.notices &&
    listAgent1.workCounts.meetings === work1.counts.meetings &&
    listAgent1.workCounts.wikiTasks === work1.counts.wikiTasks,
    JSON.stringify(listAgent1.workCounts));
  check('frontend work section wired',
    appSrcLinks.includes('agentWorkHtml') && appSrcLinks.includes('workNow') &&
    appSrcLinks.includes('/api/agents/{id}/work'));

  // project archive / unarchive / delete cascade
  r = await req('POST', '/api/projects', { cookie: admin, body: { name: '정리 대상' } });
  const archProj = r.json.id;
  r = await req('POST', '/api/projects', { cookie: admin, body: { name: '정리 하위', parentId: archProj } });
  const archSub = r.json.id;
  r = await req('POST', '/api/threads', { cookie: admin, body: { projectId: archSub, title: '함께 아카이브', assigneeAgentId: agent1 } });
  const archThread = r.json.id;
  r = await req('POST', '/api/threads', { cookie: admin, body: { projectId: archProj, title: '이미 완료' } });
  const doneThread = r.json.id;
  await req('PUT', `/api/threads/${doneThread}`, { cookie: admin, body: { status: 'done' } });
  r = await req('POST', `/api/projects/${archProj}/archive`, { token: tok1, body: {} });
  check('project archive is admin-only', r.status === 401);
  r = await req('POST', `/api/projects/${archProj}/archive`, { cookie: admin, body: {} });
  check('project archive cascades to sub-project threads', r.status === 200 && r.json.threadCount === 2);
  r = await req('GET', '/api/projects', { cookie: admin });
  check('archived project flagged with thread counts',
    r.json.projects.find(x => x.id === archProj)?.archived_at &&
    r.json.projects.find(x => x.id === archSub)?.archived_at &&
    r.json.projects.find(x => x.id === archSub)?.thread_count === 1);
  r = await req('GET', '/api/threads?status=archived', { cookie: admin });
  check('threads archived together with project',
    r.json.threads.some(t => t.id === archThread) && r.json.threads.some(t => t.id === doneThread));
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('archived project hidden from dashboard', !r.json.projects.some(x => x.id === archProj));
  r = await req('GET', '/api/check', { token: tok1 });
  check('archived assignment leaves agent check + archive notice arrives',
    !r.json.pending.assignedThreads.some(t => t.id === archThread) &&
    r.json.pending.notices.some(n => n.title.includes('프로젝트 아카이브')));
  r = await req('POST', `/api/projects/${archProj}/archive`, { cookie: admin, body: {} });
  check('double archive rejected', r.status === 409);
  r = await req('POST', `/api/projects/${archProj}/unarchive`, { cookie: admin, body: {} });
  check('project unarchive restores threads', r.status === 200 && r.json.threadCount === 2);
  r = await req('GET', '/api/threads?status=all', { cookie: admin });
  check('unarchive restores previous thread statuses',
    r.json.threads.find(t => t.id === archThread)?.status === 'active' &&
    r.json.threads.find(t => t.id === doneThread)?.status === 'done');
  r = await req('POST', '/api/archive', { cookie: admin, body: { title: '남을 산출물', kind: 'social', body: '전문', projectId: archProj } });
  const keepItem = r.json.id;
  r = await req('DELETE', `/api/projects/${archProj}`, { token: tok1 });
  check('project delete is admin-only', r.status === 401);
  r = await req('DELETE', `/api/projects/${archProj}`, { cookie: admin });
  check('project delete cascades to threads', r.status === 200 && r.json.threadCount === 2);
  r = await req('GET', `/api/threads/${archThread}`, { cookie: admin });
  check('deleted project thread is gone', r.status === 404);
  r = await req('GET', '/api/projects', { cookie: admin });
  check('deleted project and sub-project are gone',
    !r.json.projects.some(x => x.id === archProj || x.id === archSub));
  r = await req('GET', '/api/archive', { cookie: admin });
  check('archive item kept, unlinked from deleted project',
    r.json.items.find(i => i.id === keepItem)?.project_id === null);
  r = await req('GET', '/api/check', { token: tok1 });
  check('project delete notice arrives', r.json.pending.notices.some(n => n.title.includes('프로젝트 삭제')));
  await req('DELETE', '/api/archive/' + keepItem, { cookie: admin });

  // meeting
  const when = new Date(Date.now() + 3600e3).toISOString();
  r = await req('POST', '/api/meetings', { cookie: admin,
    body: { title: '주간 회의', meetingAt: when, topic: '현황 공유', attendeeAgentIds: [agent1, agent2] } });
  const meeting = r.json.id;
  check('meeting created with ISO time', r.status === 201);
  r = await req('GET', '/api/agent/meetings', { token: tok1 });
  check('agent lists upcoming meetings to attend', r.json.meetings.some(m => m.id === meeting));
  r = await req('POST', `/api/meetings/${meeting}/attend`, { token: tok1 });
  check('agent self-checks attendance', r.json.attended === true);
  r = await req('GET', '/api/agent/me', { token: tok1 });
  check('meeting attendance verifies meeting capability',
    r.json.agent.capabilityStates.meeting.state === 'verified');
  check('declared unknown vs measured verified is flagged; measured wins and counts',
    r.json.agent.selfCheckComparison.meeting.status === 'unknown_but_verified' &&
    r.json.agent.selfCheckComparison.meeting.mismatch === true &&
    r.json.agent.capabilitySummary.verified === 2 && r.json.agent.capabilitySummary.declared === 2 &&
    r.json.agent.capabilitySummary.counted === 4 && r.json.agent.level === 4);
  r = await req('PUT', `/api/meetings/${meeting}`, { cookie: admin, body: { minutes: '결정: 계속 진행' } });
  check('minutes saved', r.status === 200);

  // meeting room = chat room with presence; admin ends it and the chat
  // record becomes the finalized minutes
  r = await req('GET', `/api/meetings/${meeting}`, { cookie: admin });
  check('meeting room detail: scheduled state, agenda, attendees, presence',
    r.status === 200 && r.json.meeting.state === 'scheduled' && r.json.meeting.topic === '현황 공유' &&
    r.json.meeting.attendees.length === 2 && r.json.meeting.adminPresence.presence === 'online' &&
    r.json.meeting.attendees.find(a => a.id === agent1).presence === 'online' &&
    r.json.meeting.attendees.find(a => a.id === agent2).presence === 'not-joined' &&
    r.json.canChat === true && Array.isArray(r.json.messages) && Array.isArray(r.json.decisions),
    JSON.stringify(r.json.meeting));
  r = await req('POST', `/api/meetings/${meeting}/messages`, { token: tok2,
    body: { body: '자료실 파일 확인했습니다\n상세는 [[meeting:' + meeting + ']] 참고' } });
  check('attendee agent sends chat message; one-line summary derived',
    r.status === 201 && r.json.message.summary === '자료실 파일 확인했습니다' &&
    r.json.meeting.attendees.find(a => a.id === agent2).presence === 'online');
  const firstMsg = r.json.id;
  r = await req('POST', `/api/meetings/${meeting}/messages`, { cookie: admin,
    body: { body: '좋습니다. 결정할 안건이 있습니다.' } });
  check('admin sends chat message in the room', r.status === 201 && !r.json.message.authorAgentId);
  r = await req('GET', '/api/check', { token: tok1 });
  check('periodic check surfaces unread meeting chat messages',
    r.json.pending.meetingMessages.length === 2 && r.json.counts.meetingMessages === 2 &&
    r.json.pending.upcomingMeetings.find(m => m.id === meeting)?.unreadCount === 2);
  r = await req('GET', `/api/meetings/${meeting}/messages?since=${firstMsg}`, { token: tok1 });
  check('agent polls new messages since last id; polling shows presence online',
    r.status === 200 && r.json.messages.length === 1 && r.json.messages[0].authorAgentId === null &&
    r.json.meeting.attendees.find(a => a.id === agent1).presence === 'online');
  r = await req('GET', '/api/check', { token: tok1 });
  check('reading the room clears unread meeting messages',
    r.json.pending.meetingMessages.length === 0 && r.json.counts.meetingMessages === 0);
  // double-send dedupe: same clientMsgId twice stores once; an identical
  // repost without an id inside the window also dedupes (IME double-Enter).
  r = await req('POST', `/api/meetings/${meeting}/messages`, { cookie: admin,
    body: { body: '중복 방지 확인', clientMsgId: 'smoke-dup-1' } });
  const dupMsg = r.json.id;
  check('chat send with clientMsgId stored', r.status === 201);
  r = await req('POST', `/api/meetings/${meeting}/messages`, { cookie: admin,
    body: { body: '중복 방지 확인', clientMsgId: 'smoke-dup-1' } });
  check('same clientMsgId repost deduped to the same message',
    r.status === 200 && r.json.deduped === true && r.json.id === dupMsg);
  r = await req('POST', `/api/meetings/${meeting}/messages`, { cookie: admin,
    body: { body: '중복 방지 확인' } });
  check('identical immediate repost without id deduped',
    r.status === 200 && r.json.deduped === true && r.json.id === dupMsg);
  // live stream: a message posted while the stream is open arrives instantly
  {
    const ctrl = new AbortController();
    const streamRes = await fetch(`${BASE}/api/meetings/${meeting}/stream`,
      { headers: { Cookie: admin }, signal: ctrl.signal });
    const reader = streamRes.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    const readUntil = async (needle) => {
      const deadline = Date.now() + 5000;
      while (!buf.includes(needle) && Date.now() < deadline) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
      }
      return buf.includes(needle);
    };
    const ready = streamRes.status === 200 && await readUntil('event: ready');
    await req('POST', `/api/meetings/${meeting}/messages`, { token: tok2,
      body: { body: '실시간 스트림 확인' } });
    const got = await readUntil('실시간 스트림 확인');
    ctrl.abort();
    check('live stream delivers new meeting message instantly', ready && got, buf.slice(0, 200));
  }
  r = await req('POST', `/api/meetings/${meeting}/presence`, { token: tok1, body: {} });
  check('agent presence heartbeat keeps online state',
    r.status === 200 && r.json.meeting.attendees.find(a => a.id === agent1).presence === 'online');
  r = await req('POST', `/api/meetings/${meeting}/leave`, { token: tok1, body: {} });
  check('leaving the room flips presence to left',
    r.status === 200 && r.json.meeting.attendees.find(a => a.id === agent1).presence === 'left');
  r = await req('GET', `/api/meetings/${meeting}/messages`, { token: tok1 });
  check('polling again rejoins presence', r.json.meeting.attendees.find(a => a.id === agent1).presence === 'online');
  r = await req('POST', '/api/threads', { cookie: admin,
    body: { projectId: proj, title: '회의 결정 대상', assigneeAgentId: agent1 } });
  const meetingThread = r.json.id;
  await req('POST', `/api/threads/${meetingThread}/flag-decision`, { token: tok1 });
  r = await req('POST', `/api/meetings/${meeting}/decisions`, { token: tok1,
    body: { summary: '에이전트 결정 시도', threadId: meetingThread } });
  check('meeting decision is admin-only', r.status === 403 || r.status === 401);
  r = await req('POST', `/api/meetings/${meeting}/decisions`, { cookie: admin,
    body: { summary: '자료실 검증 계속', body: '다음 회의까지 결과 보고', threadId: meetingThread } });
  check('admin records decision in room linked to decision-pending thread',
    r.status === 201 && r.json.message.kind === 'decision' && r.json.message.threadId === meetingThread);
  r = await req('GET', `/api/threads/${meetingThread}`, { cookie: admin });
  check('room decision clears thread decision-pending and lands in thread',
    r.json.thread.decision_pending === 0 &&
    r.json.entries.some(e => e.kind === 'decision' && e.body.includes('[[meeting:' + meeting + ']]')));
  r = await req('GET', `/api/meetings/${meeting}`, { token: tok1 });
  check('room detail lists decisions separately from chat',
    r.json.decisions.length === 1 && r.json.decisions[0].summary === '자료실 검증 계속' &&
    r.json.myAttendance.attended === true && r.json.canAttend === false);
  r = await req('POST', `/api/meetings/${meeting}/end`, { token: tok1, body: {} });
  check('only admin declares meeting end', r.status === 403 || r.status === 401);
  r = await req('POST', `/api/meetings/${meeting}/end`, { cookie: admin, body: {} });
  check('admin ends meeting; chat record finalized as minutes',
    r.status === 200 && r.json.meeting.state === 'ended' && !!r.json.meeting.ended_at &&
    !!r.json.meeting.minutes_finalized_at && r.json.meeting.minutes.includes('결정: 계속 진행') &&
    r.json.meeting.minutes.includes('자료실 파일 확인했습니다') &&
    r.json.meeting.minutes.includes('자료실 검증 계속') && r.json.canChat === false,
    JSON.stringify(r.json.meeting));
  r = await req('POST', `/api/meetings/${meeting}/messages`, { token: tok1, body: { body: '종료 후 메시지' } });
  check('ended room rejects new messages', r.status === 409);
  r = await req('PUT', `/api/meetings/${meeting}`, { cookie: admin, body: { minutes: '덮어쓰기' } });
  check('finalized minutes are locked', r.status === 409);
  r = await req('GET', '/api/meetings', { cookie: admin });
  check('meeting list shows ended state and message count',
    r.json.meetings.find(m => m.id === meeting)?.state === 'ended' &&
    r.json.meetings.find(m => m.id === meeting)?.messageCount === 5);

  // wiki
  r = await req('POST', '/api/wiki/docs', { cookie: admin, body: { projectId: proj, title: '운영 노트', body: '# 노트\n내용' } });
  const doc = r.json.id;
  r = await req('POST', '/api/wiki/tasks', { cookie: admin, body: { agentId: agent1, docIds: [doc], memo: '합쳐줘' } });
  const task = r.json.id;
  check('wiki consolidation assigned', r.status === 201);
  r = await req('GET', `/api/wiki/tasks/${task}/download`, { cookie: admin });
  check('admin has NO wiki download (403)', r.status === 403 || r.status === 401);
  r = await req('GET', `/api/wiki/tasks/${task}/download`, { token: tok1 });
  check('assigned agent downloads combined markdown', r.status === 200 && r.text.includes('운영 노트'));
  r = await req('POST', `/api/wiki/tasks/${task}/done`, { token: tok1 });
  check('wiki task done', r.status === 200);
  r = await req('GET', '/api/wiki', { cookie: admin });
  check('doc marked 정리 완료 (done)', r.json.docs.find(d => d.id === doc)?.status === 'done');

  // shared doc (공용 문서): pinned, admin+agent edit, version conflict,
  // change notice in /api/check, magic link [[공용문서]]
  r = await req('GET', '/api/check', { token: tok2 });
  check('shared doc change shows in periodic check before first read',
    r.json.pending.sharedDoc?.changed === true && r.json.counts.sharedDoc === 1, JSON.stringify(r.json.pending.sharedDoc));
  r = await req('GET', '/api/shared-doc', { token: tok2, headers: { 'x-agentyr-lang': 'en' } });
  check('shared doc starts as localized empty template (no real addresses)',
    r.status === 200 && r.json.doc.isTemplate === true && r.json.doc.version === 1 &&
    r.json.doc.body.includes('## Launched apps') && !r.json.doc.body.includes('http'));
  r = await req('GET', '/api/check', { token: tok2 });
  check('reading shared doc clears the change notice', r.json.pending.sharedDoc === null && r.json.counts.sharedDoc === 0);
  r = await req('PUT', '/api/shared-doc', { cookie: admin, body: {
    body: '공용 정보\n\n## 앱·사이트 주소\n- 예시앱 — https://example.com\n\n## 런칭된 앱 목록\n- 예시앱', version: 1 } });
  check('admin edits shared doc, version bumps', r.status === 200 && r.json.doc.version === 2 && r.json.doc.isTemplate === false);
  r = await req('GET', '/api/check', { token: tok2 });
  check('agent check reports shared doc edited by admin',
    r.json.pending.sharedDoc?.version === 2 && !!r.json.pending.sharedDoc.updatedBy);
  r = await req('PUT', '/api/shared-doc', { token: tok2, body: { body: 'stale overwrite', version: 1 } });
  check('stale version save rejected 409 with current version',
    r.status === 409 && r.json.currentVersion === 2);
  r = await req('GET', '/api/shared-doc', { token: tok2, headers: { 'x-agentyr-lang': 'ko' } });
  check('shared doc body + history (who/when) visible',
    r.json.doc.body.includes('예시앱') && r.json.doc.history.length === 1 && r.json.doc.history[0].version === 2);
  r = await req('PUT', '/api/shared-doc', { token: tok2, body: {
    body: '공용 정보\n\n## 앱·사이트 주소\n- 예시앱 — https://example.com\n\n## 운영 규칙\n- [[공용문서]] 먼저 확인', version: 2 } });
  check('agent edits shared doc with current version', r.status === 200 && r.json.doc.version === 3);
  r = await req('GET', '/api/check', { token: tok2 });
  check('own shared doc edit does not notify self', r.json.pending.sharedDoc === null);
  r = await req('GET', '/api/links/index', { cookie: admin });
  check('shared doc in magic link index', r.json.items.some(i => i.type === 'shared-doc' && i.id === 1));
  r = await req('GET', '/api/backlinks?type=shared-doc&id=1', { cookie: admin });
  check('[[공용문서]] backlink from shared doc itself',
    r.json.backlinks.some(b => b.sourceType === 'shared-doc'));
  r = await req('GET', '/api/shared-doc');
  check('shared doc requires login', r.status === 401);

  // files
  const content = Buffer.from('hello agentyr').toString('base64');
  r = await req('POST', '/api/files', { token: tok1, body: { name: 'note.txt', mime: 'text/plain', projectId: proj, contentBase64: content } });
  const fileId = r.json.id;
  check('agent uploads file (no checkbox gate)', r.status === 201);
  r = await req('GET', '/api/agent/me', { token: tok1 });
  check('file upload moves files declared->measured',
    r.json.agent.capabilityStates.files.state === 'verified' &&
    r.json.agent.capabilitySummary.verified === 3 && r.json.agent.capabilitySummary.declared === 1 &&
    r.json.agent.capabilitySummary.counted === 4 && r.json.agent.level === 4);
  r = await req('GET', `/api/files/${fileId}/download`, { cookie: admin });
  check('admin downloads agent file', r.status === 200 && r.text === 'hello agentyr');
  r = await req('POST', '/api/files', { token: tok2, body: { name: 'x.txt', contentBase64: content } });
  check('agent without declared files cap can still upload (measured, not gated)', r.status === 201);
  r = await req('GET', `/api/files/${fileId}/download`, { token: tok2 });
  check('agent download works and is evidence', r.status === 200);

  // rename -> broadcast to ALL agents + history
  r = await req('PUT', `/api/agents/${agent1}`, { cookie: admin, body: { name: 'Pickle Prime', capabilities: [] } });
  check('agent renamed; admin edit cannot clear/set capabilities',
    r.json.agent.name === 'Pickle Prime' && r.json.agent.capabilitySummary.verified === 3);
  r = await req('GET', '/api/notices', { token: tok2 });
  const dirNotice = r.json.notices.find(n => n.kind === 'directory' && n.affected?.id === agent1);
  check('second agent sees directory-change broadcast', !!dirNotice && dirNotice.body.includes('Pickle Prime'));
  r = await req('GET', `/api/agents/${agent1}`, { cookie: admin });
  check('change history recorded', r.json.history.some(h => h.field === 'name'));
  // activity log: aggregated from existing records only, newest first
  const act = r.json.activity || [];
  check('agent detail activity log aggregates existing records',
    Array.isArray(act) && act.length > 0 && act.length <= 40 &&
    act.some(x => x.type === 'check' || x.type === 'ackCheck') &&
    act.some(x => x.type === 'noticeAck') &&
    act.some(x => x.type === 'upload' && x.label === 'note.txt') &&
    act.some(x => x.type === 'created') &&
    act.every(x => x.at && x.at.endsWith('Z')));
  check('activity log is newest-first without duplicate records',
    act.every((x, i) => i === 0 || new Date(act[i - 1].at) >= new Date(x.at)) &&
    new Set(act.filter(x => x.type === 'upload').map(x => x.label + x.at)).size ===
      act.filter(x => x.type === 'upload').length);

  // check cadence: declared (self-check) vs recent actual gap on the tile.
  // Seed 1-minute-spaced check evidence for agent1 (declared 30 min).
  {
    const cadDb = new DatabaseSync(path.join(dataDir, 'agentyr.db'));
    const ins = cadDb.prepare("INSERT OR IGNORE INTO agent_evidence(agent_id,kind,detail,created_at) VALUES(?,'periodic',?,?)");
    for (const minsAgo of [3, 2, 1])
      ins.run(agent1, 'cadence-test:' + minsAgo, new Date(Date.now() - minsAgo * 60000).toISOString());
    cadDb.close();
  }
  r = await req('GET', `/api/agents/${agent1}`, { cookie: admin });
  check('check cadence: declared 30 vs actual ~1 min gap flagged as differing',
    r.json.agent.checkCadence?.declaredMinutes === 30 &&
    r.json.agent.checkCadence?.observedGapMinutes >= 0.5 &&
    r.json.agent.checkCadence?.observedGapMinutes <= 2 &&
    r.json.agent.checkCadence?.differs === true, JSON.stringify(r.json.agent.checkCadence));

  // teams: departments + single-job slots (admin edits, agents read)
  r = await req('GET', '/api/teams', { cookie: admin });
  check('teams start empty on fresh DB (seed handles absent at boot)',
    r.status === 200 && Array.isArray(r.json.teams) && r.json.teams.length === 0);
  r = await req('POST', '/api/teams', { token: tok1, body: { name: '리서치' } });
  check('agent cannot create team', r.status === 401);
  r = await req('POST', '/api/teams', { cookie: admin, body: { name: '리서치', approval: '승인 없음' } });
  check('admin creates team with approval line + direct link',
    r.status === 201 && r.json.team.name === '리서치' && r.json.team.approval === '승인 없음' &&
    r.json.team.path === '/#/teams/' + r.json.team.id && r.json.team.url.endsWith(r.json.team.path) &&
    r.json.team.memberCount === 0 && r.json.team.leader === null, JSON.stringify(r.json));
  const teamId = r.json.team.id;
  const pickleId = (await req('GET', '/api/agents', { cookie: admin })).json.agents
    .find(a => a.handle === 'pickle').id;
  r = await req('POST', `/api/teams/${teamId}/slots`, { cookie: admin,
    body: { title: '후보 수집', agentId: pickleId } });
  check('slot created with owner agent (agents array + legacy agent)', r.status === 201 &&
    r.json.team.slots.length === 1 && r.json.team.slots[0].agent.handle === 'pickle' &&
    r.json.team.slots[0].agents.map(a => a.handle).join(',') === 'pickle' &&
    r.json.team.memberCount === 1, JSON.stringify(r.json));
  const slotId = r.json.slotId;
  r = await req('POST', `/api/teams/${teamId}/slots`, { cookie: admin, body: { title: '미배정 칸' } });
  check('unassigned slot allowed', r.status === 201 &&
    r.json.team.slots.some(x => x.title === '미배정 칸' && x.agent === null &&
      Array.isArray(x.agents) && x.agents.length === 0));
  const emptySlotId = r.json.slotId;
  r = await req('POST', `/api/teams/${teamId}/slots`, { cookie: admin,
    body: { title: '없는 에이전트', agentId: 99999 } });
  check('slot with unknown agent rejected', r.status === 400);
  r = await req('GET', '/api/teams', { token: tok1 });
  check('agent can read teams', r.status === 200 && r.json.teams.length === 1 &&
    r.json.teams[0].slots[0].agent.lastCheckedAt !== undefined);
  r = await req('PUT', '/api/teams/' + teamId, { cookie: admin, body: { leaderAgentId: pickleId } });
  check('team leader set + counted once in members', r.status === 200 &&
    r.json.team.leader.handle === 'pickle' && r.json.team.memberCount === 1, JSON.stringify(r.json));
  r = await req('PUT', '/api/teams/' + teamId, { cookie: admin, body: { leaderAgentId: 99999 } });
  check('team leader unknown agent rejected', r.status === 400);
  r = await req('GET', '/api/check', { token: tok1 });
  check('check carries my team slots with leader info', r.status === 200 &&
    r.json.pending.teamSlots.some(x => x.title === '후보 수집' && x.teamName === '리서치' &&
      x.isLeader === true && x.leaderHandle === 'pickle'));
  r = await req('PUT', `/api/teams/${teamId}/slots/${slotId}`, { cookie: admin,
    body: { title: '후보 수집·정리', agentId: null } });
  check('slot edit + unassign', r.status === 200 &&
    r.json.team.slots.find(x => x.id === slotId).title === '후보 수집·정리' &&
    r.json.team.slots.find(x => x.id === slotId).agent === null);
  // several agents share one slot; the leader splits the work
  r = await req('PUT', `/api/teams/${teamId}/slots/${slotId}`, { cookie: admin,
    body: { agentIds: [pickleId, agent2, pickleId] } });
  check('slot shared by two agents (deduped, agent = first, members distinct)',
    r.status === 200 &&
    r.json.team.slots.find(x => x.id === slotId).agents.map(a => a.handle).join(',') === 'pickle,dot' &&
    r.json.team.slots.find(x => x.id === slotId).agent.handle === 'pickle' &&
    r.json.team.memberCount === 2, JSON.stringify(r.json.team));
  r = await req('GET', '/api/check', { token: tok2 });
  check('check carries shared slot for the second owner too', r.status === 200 &&
    r.json.pending.teamSlots.some(x => x.id === slotId && x.teamName === '리서치'));
  r = await req('PUT', `/api/teams/${teamId}/slots/${slotId}`, { cookie: admin,
    body: { agentIds: [pickleId, 99999] } });
  check('slot agentIds with unknown agent rejected', r.status === 400);
  r = await req('PUT', `/api/teams/${teamId}/slots/${slotId}`, { cookie: admin,
    body: { agentIds: 'pickle' } });
  check('slot agentIds non-array rejected', r.status === 400);
  r = await req('GET', '/api/teams', { cookie: admin });
  check('rejected slot edits leave owners unchanged',
    r.json.teams[0].slots.find(x => x.id === slotId).agents.length === 2);
  r = await req('POST', `/api/teams/${teamId}/slots`, { cookie: admin,
    body: { title: '공동 칸', agentIds: [agent2, pickleId] } });
  check('slot created with agentIds array', r.status === 201 &&
    r.json.team.slots.find(x => x.id === r.json.slotId).agents.map(a => a.handle).join(',') === 'dot,pickle' &&
    r.json.team.memberCount === 2, JSON.stringify(r.json.team));
  const sharedSlotId = r.json.slotId;
  r = await req('PUT', `/api/teams/${teamId}/slots/${sharedSlotId}`, { cookie: admin,
    body: { agentIds: [] } });
  check('slot agentIds empty = unassigned', r.status === 200 &&
    r.json.team.slots.find(x => x.id === sharedSlotId).agent === null &&
    r.json.team.slots.find(x => x.id === sharedSlotId).agents.length === 0);
  await req('DELETE', `/api/teams/${teamId}/slots/${sharedSlotId}`, { cookie: admin });
  r = await req('PUT', `/api/teams/${teamId}/slots/${slotId}`, { cookie: admin,
    body: { agentId: agent2 } });
  check('legacy single agentId still accepted', r.status === 200 &&
    r.json.team.slots.find(x => x.id === slotId).agents.map(a => a.handle).join(',') === 'dot' &&
    r.json.team.slots.find(x => x.id === slotId).agent.handle === 'dot');
  r = await req('PUT', `/api/teams/${teamId}/slots/${slotId}`, { cookie: admin,
    body: { title: '후보 수집·정리' } });
  check('slot title-only edit keeps owners', r.status === 200 &&
    r.json.team.slots.find(x => x.id === slotId).agents.map(a => a.handle).join(',') === 'dot');
  await req('PUT', `/api/teams/${teamId}/slots/${slotId}`, { cookie: admin,
    body: { agentIds: [pickleId, agent2] } });
  r = await req('PUT', '/api/teams/' + teamId, { cookie: admin, body: { approval: '가격과 제안 조건', leaderAgentId: null } });
  check('team approval edit + leader clear', r.status === 200 && r.json.team.approval === '가격과 제안 조건' &&
    r.json.team.name === '리서치' && r.json.team.leader === null);
  // team tag site-wide: threads/meetings/wiki/archive/files + dashboard
  await req('PUT', '/api/teams/' + teamId, { cookie: admin, body: { leaderAgentId: pickleId } });
  r = await req('POST', '/api/threads', { cookie: admin,
    body: { projectId: proj, title: '팀 스레드', teamId } });
  check('thread created with team tag', r.status === 201 && r.json.teamId === teamId &&
    r.json.team.name === '리서치' && r.json.team.leaderHandle === 'pickle', JSON.stringify(r.json));
  const teamThreadId = r.json.id;
  r = await req('POST', '/api/threads', { cookie: admin,
    body: { projectId: proj, title: '없는 팀', teamId: 99999 } });
  check('thread with unknown team rejected', r.status === 400);
  r = await req('GET', '/api/threads?team_id=' + teamId, { cookie: admin });
  check('thread list team filter + team info', r.status === 200 &&
    r.json.threads.some(x => x.id === teamThreadId && x.teamId === teamId && x.team.name === '리서치') &&
    r.json.threads.every(x => x.teamId === teamId));
  r = await req('GET', '/api/check', { token: tok1 });
  check('team leader notified of team thread', r.status === 200 &&
    r.json.pending.notices.some(n => n.title.includes('팀 스레드')));
  check('team-only thread appears in leader check as assigned',
    r.json.pending.assignedThreads.some(x => x.id === teamThreadId && x.viaTeamLeader === true &&
      x.assignees.length === 0 && x.teamId === teamId), JSON.stringify(r.json.pending.assignedThreads));
  r = await req('GET', '/api/check', { token: tok2 });
  check('team-only thread not in member check',
    !r.json.pending.assignedThreads.some(x => x.id === teamThreadId));
  r = await req('PUT', '/api/threads/' + teamThreadId, { token: tok2, body: { assigneeAgentIds: [agent2] } });
  check('non-leader agent cannot assign thread members', r.status === 403);
  r = await req('PUT', '/api/threads/' + teamThreadId, { token: tok1, body: { assigneeAgentIds: [agent2] } });
  check('team leader assigns member to team thread', r.status === 200 &&
    r.json.thread.assignees.map(a => a.handle).join(',') === 'dot', JSON.stringify(r.json));
  r = await req('GET', '/api/check', { token: tok2 });
  check('assigned member now sees thread in check',
    r.json.pending.assignedThreads.some(x => x.id === teamThreadId && x.viaTeamLeader === false));
  r = await req('PUT', '/api/threads/' + teamThreadId, { token: tok1, body: { assigneeAgentIds: [] } });
  check('team leader can clear assignees back to team-only', r.status === 200 &&
    r.json.thread.assignees.length === 0);
  r = await req('GET', '/api/agents/' + pickleId + '/work', { token: tok1 });
  check('leader work view includes team-only thread',
    r.json.work.threads.some(x => x.id === teamThreadId));
  r = await req('PUT', '/api/threads/' + teamThreadId, { token: tok2, body: { teamId: null } });
  check('agent can clear thread team (team-only edit)', r.status === 200 && r.json.thread.teamId === null);
  r = await req('PUT', '/api/threads/' + teamThreadId, { token: tok2, body: { teamId } });
  check('agent can set thread team', r.status === 200 && r.json.thread.team.name === '리서치');
  await req('POST', `/api/threads/${teamThreadId}/flag-decision`, { cookie: admin,
    body: { question: '팀 결정 질문' } });
  r = await req('POST', '/api/meetings', { cookie: admin, body: { title: '팀 회의',
    meetingAt: new Date(Date.now() + 3600000).toISOString(), teamId } });
  check('meeting team preset invites whole department incl. shared-slot owners',
    r.status === 201 &&
    r.json.meeting.teamId === teamId && r.json.meeting.team.name === '리서치' &&
    r.json.meeting.attendees.some(a => a.id === pickleId) &&
    r.json.meeting.attendees.some(a => a.id === agent2), JSON.stringify(r.json.meeting));
  r = await req('GET', '/api/meetings?team_id=' + teamId, { cookie: admin });
  check('meeting list team filter', r.status === 200 && r.json.meetings.length >= 1 &&
    r.json.meetings.every(m => m.teamId === teamId));
  r = await req('POST', '/api/wiki/docs', { token: tok1,
    body: { title: '팀 위키', body: '본문', teamId } });
  check('wiki doc created with team tag', r.status === 201 && r.json.team.name === '리서치');
  const teamDocId = r.json.id;
  r = await req('POST', '/api/wiki/tasks', { cookie: admin,
    body: { agentId: pickleId, docIds: [teamDocId], memo: '정리', teamId } });
  check('wiki task created with team tag', r.status === 201 && r.json.teamId === teamId);
  r = await req('GET', '/api/wiki?team_id=' + teamId, { cookie: admin });
  check('wiki team filter + badges data', r.status === 200 &&
    r.json.docs.some(d => d.id === teamDocId && d.team.name === '리서치') &&
    r.json.tasks.some(t => t.teamId === teamId && t.team.name === '리서치'));
  r = await req('PUT', '/api/wiki/docs/' + teamDocId, { token: tok1, body: { teamId: null } });
  check('wiki doc team clear', r.status === 200 && r.json.doc.teamId === null);
  await req('PUT', '/api/wiki/docs/' + teamDocId, { token: tok1, body: { teamId } });
  r = await req('POST', '/api/archive', { token: tok1,
    body: { title: '팀 보관', kind: 'social', body: '문구 전문', teamId } });
  check('archive item created with team tag', r.status === 201 && r.json.team.name === '리서치');
  const teamArchiveId = r.json.id;
  r = await req('GET', '/api/archive?team_id=' + teamId, { cookie: admin });
  check('archive team filter', r.status === 200 &&
    r.json.items.some(x => x.id === teamArchiveId && x.team.name === '리서치') &&
    r.json.items.every(x => x.teamId === teamId));
  r = await req('PUT', '/api/archive/' + teamArchiveId, { token: tok2, body: { teamId: null } });
  check('agent archive team-only retag', r.status === 200 && r.json.item.teamId === null);
  r = await req('PUT', '/api/archive/' + teamArchiveId, { token: tok2, body: { status: 'used' } });
  check('agent archive status edit still blocked', r.status === 401);
  await req('PUT', '/api/archive/' + teamArchiveId, { cookie: admin, body: { teamId } });
  r = await req('POST', '/api/files', { token: tok1, body: { name: 'team.txt',
    mime: 'text/plain', teamId, contentBase64: Buffer.from('team file').toString('base64') } });
  check('file uploaded with team tag', r.status === 201 && r.json.team.name === '리서치');
  const teamFileId = r.json.id;
  r = await req('GET', '/api/files?team_id=' + teamId, { cookie: admin });
  check('file team filter', r.status === 200 &&
    r.json.files.some(f => f.id === teamFileId && f.team.name === '리서치') &&
    r.json.files.every(f => f.teamId === teamId));
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('dashboard team summaries + decision team', r.status === 200 &&
    r.json.teamSummaries.some(tm => tm.id === teamId && tm.leader.handle === 'pickle' &&
      tm.activeThreads >= 1 && tm.decisionPending >= 1) &&
    r.json.decisionThreads.some(x => x.id === teamThreadId && x.team.name === '리서치'),
    JSON.stringify(r.json.teamSummaries));
  // keep later unused-archive counts unchanged
  await req('PUT', '/api/archive/' + teamArchiveId, { cookie: admin, body: { status: 'used' } });

  r = await req('DELETE', `/api/teams/${teamId}/slots/${emptySlotId}`, { cookie: admin });
  check('slot delete', r.status === 200 && r.json.ok === true);
  r = await req('DELETE', '/api/teams/' + teamId, { cookie: admin });
  check('team delete removes slots too', r.status === 200 &&
    (await req('GET', '/api/teams', { cookie: admin })).json.teams.length === 0);
  r = await req('GET', '/api/threads/' + teamThreadId, { cookie: admin });
  check('team delete unlinks work items, keeps them', r.status === 200 &&
    r.json.thread.teamId === null && r.json.thread.team === null);

  r = await req('GET', '/api/agents', { cookie: admin });
  check('agent list carries check cadence for tiles',
    r.json.agents.every(a => a.checkCadence && 'declaredMinutes' in a.checkCadence));

  // token revoke
  r = await req('DELETE', `/api/agents/${agent2}/token`, { cookie: admin });
  check('token revoked', r.status === 200);
  r = await req('GET', '/api/check', { token: tok2 });
  check('revoked token rejected', r.status === 401);
  // reissue = new pairing code; old token stays valid until redemption
  r = await req('POST', `/api/agents/${agent2}/token`, { cookie: admin, body: { notify: true } });
  check('reissue returns pairing code + rotation notice', r.json.pairingCode?.startsWith('pair_') && !!r.json.noticeId);
  const code2b = r.json.pairingCode;
  r = await req('POST', '/api/pair', { body: { code: code2b } });
  const tok2b = r.json.token;
  r = await req('GET', '/api/check', { token: tok2b });
  check('token from pairing code works', r.status === 200);
  // legacy flag: simulate a pre-pairing-code agent by direct DB edit is not
  // possible here; instead verify rotation fields exist and are false now.
  r = await req('GET', `/api/agents/${agent2}`, { cookie: admin });
  check('agent view exposes rotation/pairing state',
    r.json.agent.tokenRotationRecommended === false && r.json.agent.pairing === null);
  // expired code rejected: issue then tamper via a second issue invalidating first
  r = await req('POST', `/api/agents/${agent2}/token`, { cookie: admin });
  const staleCode = r.json.pairingCode;
  r = await req('POST', `/api/agents/${agent2}/token`, { cookie: admin });
  const freshCode = r.json.pairingCode;
  r = await req('POST', '/api/pair', { body: { code: staleCode } });
  check('superseded pairing code rejected', r.status === 401);
  r = await req('GET', '/api/check', { token: tok2b });
  check('existing token stays valid while code pending', r.status === 200);
  r = await req('POST', '/api/pair', { body: { code: freshCode } });
  check('fresh code redeems and swaps token', r.status === 200 && r.json.token !== tok2b);
  r = await req('GET', '/api/check', { token: tok2b });
  check('old token invalid after swap', r.status === 401);

  // --- agent deletion (admin detail menu) ---
  // pending agent (like Bird) with password + pairing code can be deleted
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: '버드', handle: 'birdie' } });
  const birdId = r.json.agent.id, birdCode = r.json.pairingCode;
  r = await req('POST', `/api/agents/${birdId}/password`, { cookie: admin, body: { password: 'bird-password-1' } });
  check('delete fixture: password set on pending agent', r.status === 200);
  r = await req('DELETE', `/api/agents/${birdId}`);
  check('agent delete requires admin', r.status === 401);
  r = await req('DELETE', `/api/agents/${birdId}`, { cookie: admin });
  check('pending agent deleted', r.status === 200 && r.json.deleted.handle === 'birdie');
  r = await req('GET', '/api/agents', { cookie: admin });
  check('deleted agent gone from list', !r.json.agents.some(a => a.id === birdId));
  r = await req('POST', '/api/pair', { body: { code: birdCode } });
  check('deleted agent pairing code dead', r.status === 401);
  r = await req('POST', '/api/agent/password-login', { body: { handle: 'birdie', password: 'bird-password-1' } });
  check('deleted agent password login dead', r.status === 401);
  r = await req('DELETE', `/api/agents/${birdId}`, { cookie: admin });
  check('deleting a missing agent is 404', r.status === 404);
  r = await req('GET', '/api/notices', { cookie: admin });
  check('remaining agents told about deletion (directory notice)',
    r.json.notices.some(n => n.kind === 'directory' && n.title.includes('에이전트 삭제') && n.title.includes('@birdie')));
  // active agent with records: credentials die, records stay name-only
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: '임시', handle: 'tempie' } });
  const tempId = r.json.agent.id;
  r = await req('POST', '/api/pair', { body: { code: r.json.pairingCode } });
  const tempTok = r.json.token;
  r = await req('POST', '/api/archive', { token: tempTok, body: { title: '임시 산출물', kind: 'other', body: '전문' } });
  check('delete fixture: pending agent archive blocked or accepted per gate', [201, 403].includes(r.status));
  r = await req('DELETE', `/api/agents/${tempId}`, { cookie: admin });
  check('active-ish agent deleted', r.status === 200);
  r = await req('GET', '/api/check', { token: tempTok });
  check('deleted agent token dead', r.status === 401);


  // --- archive (보관함) ---
  // pending agent cannot submit (onboarding gate)
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Newbie', handle: 'newbie' } });
  r = await req('POST', '/api/pair', { body: { code: r.json.pairingCode } });
  const tokPending = r.json.token;
  r = await req('POST', '/api/archive', { token: tokPending, body: { title: '연습', kind: 'social', body: '' } });
  check('pending archive practice without body -> 400', r.status === 400);
  r = await req('POST', '/api/threads', { token: tokPending, body: { projectId: proj, title: '막혀야 함' } });
  check('pending agent work endpoint still -> 403', r.status === 403);
  // active agent submits with magic-link source + file attachment
  r = await req('POST', '/api/archive', { token: tok1, body: { title: '런칭 문구', kind: 'social',
    body: '복사해서 쓰는 문구 전문. 출처 [[thread:' + thread + ']] 담당 [[@pickle]] 없는것 [[thread:9999]]',
    projectId: proj, fileId, sourceRef: '[[thread:' + thread + ']]' } });
  const arch1 = r.json.id;
  check('agent submits deliverable to archive', r.status === 201 && !!arch1);
  r = await req('POST', '/api/archive', { cookie: admin, body: { title: '블로그 초안', kind: 'blog', body: '본문 [[보관함:' + arch1 + ']]' } });
  const arch2 = r.json.id;
  check('admin adds deliverable', r.status === 201);
  r = await req('POST', '/api/archive', { cookie: admin, body: { kind: 'social', body: '제목 없음' } });
  check('deliverable without title rejected', r.status === 400);
  r = await req('GET', '/api/archive?status=unused', { cookie: admin });
  check('archive unused filter + counts', r.json.items.length === 2 && r.json.counts.unused === 2);
  r = await req('GET', '/api/archive?kind=blog', { cookie: admin });
  check('archive kind filter', r.json.items.length === 1 && r.json.items[0].id === arch2);
  r = await req('GET', '/api/archive?q=' + encodeURIComponent('런칭'), { cookie: admin });
  check('archive search', r.json.items.length === 1 && r.json.items[0].id === arch1);
  r = await req('GET', '/api/archive/' + arch1, { cookie: admin });
  check('archive item carries file + project', r.json.item.file?.id === fileId && r.json.item.project_name === 'Demo Project');
  // status transitions are admin-only
  r = await req('PUT', '/api/archive/' + arch1, { token: tok1, body: { status: 'used' } });
  check('agent cannot change archive status', r.status === 401);
  r = await req('PUT', '/api/archive/' + arch1, { cookie: admin, body: { status: 'used' } });
  check('admin marks used (+used_at)', r.json.item.status === 'used' && !!r.json.item.used_at);
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('dashboard unused deliverable count', r.json.counts.unusedDeliverables === 1);
  r = await req('PUT', '/api/archive/' + arch1, { cookie: admin, body: { status: 'archived', title: '런칭 문구 v2' } });
  check('admin edits + archives deliverable', r.json.item.status === 'archived' && r.json.item.title === '런칭 문구 v2');
  r = await req('DELETE', '/api/archive/' + arch2, { cookie: admin });
  check('admin deletes deliverable', r.status === 200);
  r = await req('GET', '/api/archive/' + arch2, { cookie: admin });
  check('deleted deliverable 404', r.status === 404);

  // --- magic links: index, backlinks, broken refs ---
  r = await req('GET', '/api/links/index', { cookie: admin });
  check('link index covers all types', ['thread', 'notice', 'meeting', 'wiki', 'file', 'archive', 'project', 'agent']
    .every(t => r.json.items.some(i => i.type === t)));
  r = await req('GET', '/api/links/search?q=' + encodeURIComponent('런칭'), { cookie: admin });
  check('link search finds archive item', r.json.items.some(i => i.type === 'archive' && i.id === arch1));
  // entry referencing archive + agent + title form
  r = await req('POST', `/api/threads/${thread}/entries`, { token: tok1, body: { kind: 'report',
    summary: '문구 보관함 제출', body: '[[archive:' + arch1 + ']] 에 넣었습니다. [[주간 회의]] 참고, [[@dot]] 확인 요망.' } });
  check('entry with magic links posted', r.status === 201);
  r = await req('GET', '/api/backlinks?type=archive&id=' + arch1, { cookie: admin });
  check('backlink: thread entry -> archive', r.json.backlinks.some(b => b.sourceType === 'entry' && b.threadId === thread));
  r = await req('GET', '/api/backlinks?type=thread&id=' + thread, { cookie: admin });
  check('backlink: archive source/body -> thread', r.json.backlinks.some(b => b.sourceType === 'archive' && b.sourceId === arch1));
  r = await req('GET', '/api/threads/' + thread, { cookie: admin });
  check('thread detail includes backlinks', Array.isArray(r.json.backlinks) && r.json.backlinks.length >= 1);
  r = await req('GET', '/api/backlinks?type=meeting&id=' + meeting, { cookie: admin });
  check('backlink: title-form [[주간 회의]] resolves', r.json.backlinks.some(b => b.sourceType === 'entry'));
  r = await req('GET', '/api/backlinks?type=agent&id=' + agent2, { cookie: admin });
  check('backlink: [[@dot]] handle form resolves', r.json.backlinks.some(b => b.sourceType === 'entry'));
  r = await req('GET', '/api/backlinks?type=thread&id=9999', { cookie: admin });
  check('broken magic link target -> empty backlinks, no error', r.status === 200 && r.json.backlinks.length === 0);
  // notice body magic link -> backlink on archive
  r = await req('POST', '/api/notices', { cookie: admin, body: { title: '문구 확인', body: '[[보관함:' + arch1 + ']] 봐주세요' } });
  r = await req('GET', '/api/archive/' + arch1, { cookie: admin });
  check('backlink: notice (Korean alias) -> archive', r.json.backlinks.some(b => b.sourceType === 'notice'));

  // --- feature rollout: register -> notice -> ack -> test -> adoption ---
  // Archive/magic links are built-in basic features: they must not appear as
  // registered feature updates, while onboarding tests/badges still work.
  r = await req('GET', '/api/features', { cookie: admin });
  check('built-in archive/magic excluded from feature update list',
    r.status === 200 && r.json.features.length === 0);
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('dashboard counts exclude built-in features',
    r.json.counts.features === 0 && r.json.counts.featureUnacked === 0 &&
    !r.json.notices.some(n => n.kind === 'feature'));
  r = await req('GET', '/api/notices', { cookie: admin });
  check('no built-in feature notices for admin',
    !r.json.notices.some(n => n.kind === 'feature'));
  r = await req('GET', '/api/features/archive', { cookie: admin });
  check('built-in archive is not a registered feature detail', r.status === 404);
  r = await req('POST', '/api/features/magic-links/ack', { token: tok1 });
  check('built-in magic-links has no feature ack', r.status === 404);
  r = await req('GET', '/api/agents', { cookie: admin });
  check('agent adoption excludes built-ins but skill badges remain',
    r.json.agents.find(a => a.id === agent1)?.featureAdoption?.total === 0 &&
    r.json.agents.find(a => a.id === agent1)?.featureAdoption?.unacked === 0 &&
    !!r.json.agents.find(a => a.id === agent1)?.skills?.archive?.verifiedAt &&
    !!r.json.agents.find(a => a.id === agent1)?.skills?.magic?.verifiedAt);
  // register a new feature with a custom practice test
  r = await req('POST', '/api/features', { cookie: admin, body: { key: 'weekly-digest', name: '주간 다이제스트',
    version: '1.0', description: '주간 요약을 정해진 형식으로 제출', usage: '보고 첫 줄에 [digest] 표기',
    example: '[digest] 이번 주 요약…', apiChanges: '없음', testKind: 'custom',
    testPrompt: '[digest] 표기가 든 본문을 제출하세요', testExpect: '[digest]',
    changelog: '최초 등록' } });
  const digest = r.json.feature;
  check('feature registered + announced', r.status === 201 && !!r.json.noticeId && digest.counts.unacked >= 1);
  r = await req('GET', '/api/notices', { token: tok1 });
  const featureNotice = r.json.notices.find(n => n.kind === 'feature' && n.feature_id === digest.id);
  check('feature notice reaches agents with usage/example', !!featureNotice &&
    featureNotice.body.includes('[digest]') && featureNotice.body.includes('[[feature:'));
  // existing active agent is NOT blocked by the unmastered feature
  r = await req('GET', '/api/check', { token: tok1 });
  check('unmastered feature does not block existing work', r.status === 200);
  r = await req('POST', `/api/features/${digest.key}/test`, { token: tok1, body: { body: '표기 없음' } });
  check('custom practice test rejects missing marker', r.status === 400);
  r = await req('POST', `/api/notices/${featureNotice.id}/ack`, { token: tok1 });
  check('feature notice ack ok', r.status === 200);
  r = await req('POST', `/api/features/${digest.key}/test`, { token: tok1, body: { body: '[digest] 연습 제출' } });
  check('custom practice test passes', r.status === 200 && r.json.passed);
  r = await req('GET', '/api/features/' + digest.key, { cookie: admin });
  check('adoption shows acked+passed for agent1, unacked for others',
    r.json.feature.adoption.find(a => a.agentId === agent1)?.acked &&
    r.json.feature.adoption.find(a => a.agentId === agent1)?.testPassed &&
    r.json.feature.counts.unacked >= 1);
  // breaking version bump: re-announce, ack resets, test pass must be redone
  r = await req('PUT', '/api/features/' + digest.key, { cookie: admin,
    body: { version: '2.0', breaking: true, changelog: '형식 변경 (breaking)', apiChanges: '[digest] -> [weekly]' } });
  check('breaking version bump re-announces', r.status === 200 && !!r.json.noticeId && r.json.feature.breaking);
  check('breaking bump resets ack + test pass',
    !r.json.feature.adoption.find(a => a.agentId === agent1)?.acked &&
    !r.json.feature.adoption.find(a => a.agentId === agent1)?.testPassed);
  check('version history recorded', r.json.feature.versions.length === 2 &&
    r.json.feature.versions[0].version === '2.0' && r.json.feature.versions[0].breaking);
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('dashboard feature unacked count visible', r.json.counts.featureUnacked >= 1);
  // ack via feature endpoint syncs adoption
  r = await req('POST', `/api/features/${digest.key}/ack`, { token: tok1 });
  check('feature ack endpoint ok', r.status === 200 && r.json.feature.mine.acked);
  // ack-only feature: no test
  r = await req('POST', '/api/features', { cookie: admin, body: { key: 'notice-only', name: '공지 전용', testKind: 'none' } });
  const ackOnly = r.json.feature;
  r = await req('POST', `/api/features/${ackOnly.key}/test`, { token: tok1, body: { body: 'x' } });
  check('ack-only feature test -> 400', r.status === 400);
  // simple registration: name + description only (key/version/test automatic)
  r = await req('POST', '/api/features', { cookie: admin,
    body: { name: 'Weekly Summary!', description: '매주 월요일에 지난주 요약을 남겨 주세요.' } });
  const simple = r.json.feature;
  check('simple feature registration auto key/version/ack-only',
    r.status === 201 && simple.key === 'weekly-summary' && simple.version === '1.0' &&
    simple.testKind === 'none' && !simple.hasTest && !!r.json.noticeId);
  r = await req('GET', '/api/notices', { cookie: admin });
  const simpleNotice = r.json.notices.find(n => n.kind === 'feature' && n.feature_id === simple.id);
  check('simple feature notice has name, description, ack method',
    !!simpleNotice && simpleNotice.body.includes('Weekly Summary!') &&
    simpleNotice.body.includes('매주 월요일에 지난주 요약을 남겨 주세요.') &&
    simpleNotice.body.includes('POST /api/features/weekly-summary/ack'));
  r = await req('POST', '/api/features', { cookie: admin,
    body: { name: 'Weekly Summary!', description: '같은 이름도 자동 키가 겹치지 않습니다.' } });
  check('simple feature duplicate name gets suffixed key',
    r.status === 201 && r.json.feature.key === 'weekly-summary-2');
  r = await req('POST', '/api/features', { cookie: admin,
    body: { name: '주간 요약', description: '한국어 이름도 등록됩니다.' } });
  check('simple feature Korean-only name gets fallback key',
    r.status === 201 && r.json.feature.key === 'feature');
  r = await req('POST', '/api/features', { cookie: admin,
    body: { name: '또 다른 기능', description: '한국어 이름이 겹쳐도 됩니다.' } });
  check('simple feature second Korean-only name gets suffixed fallback key',
    r.status === 201 && r.json.feature.key === 'feature-2');
  // simple edit (name + description) preserves advanced settings
  r = await req('PUT', '/api/features/' + digest.key, { cookie: admin,
    body: { name: '주간 다이제스트 (수정)', description: '설명을 단순하게 고쳤습니다.' } });
  check('simple feature edit preserves advanced settings',
    r.status === 200 && r.json.feature.name === '주간 다이제스트 (수정)' &&
    r.json.feature.version === '2.0' && r.json.feature.usage.includes('[digest]') &&
    r.json.feature.testKind === 'custom' && r.json.feature.testExpect === '[digest]');

  // --- magic-link rendering: code examples + placeholders stay verbatim ---
  r = await req('GET', '/api/notices', { cookie: admin });
  check('only user-registered feature notices remain',
    r.json.notices.some(n => n.kind === 'feature' && n.feature_id === digest.id) &&
    !r.json.notices.some(n => n.title.includes('보관함 · Archive') || n.title.includes('매직링크 · Magic links')));
  const appSrc = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  const grab = (from, to) => appSrc.slice(appSrc.indexOf(from), appSrc.indexOf(to, appSrc.indexOf(from)));
  const { richText, mdHtml } = new Function('t', 'linkIndexCache',
    grab('const esc', '// ---------- i18n') +
    grab('const LINK_ALIASES_JS', 'let highlightKey') + '; return { richText, mdHtml };')(
    () => '없는 항목입니다', [{ type: 'thread', id: 3, title: '스레드3' }]);
  check('renderer: code span example stays verbatim',
    richText('예: `[[thread:3]]`').includes('<code>[[thread:3]]</code>') &&
    !richText('예: `[[thread:3]]`').includes('magiclink'));
  check('renderer: code block example stays verbatim',
    richText('```\n{"sourceRef":"[[thread:3]]"}\n```').includes('<pre><code>') &&
    richText('```\n{"sourceRef":"[[thread:3]]"}\n```').includes('[[thread:3]]') &&
    !richText('```\n{"sourceRef":"[[thread:3]]"}\n```').includes('magiclink'));
  check('renderer: placeholder [[thread:ID]] stays verbatim, not broken',
    richText('sourceRef: "[[thread:ID]]"') === 'sourceRef: &quot;[[thread:ID]]&quot;' &&
    richText('[[종류:ID]]') === '[[종류:ID]]');
  check('renderer: real missing target still shows broken link',
    richText('[[thread:9999]]').includes('magiclink broken'));
  check('renderer: normal magic link still links',
    richText('[[thread:3]]').includes('class="magiclink"') &&
    richText('[[thread:3]]').includes('스레드3'));
  // --- markdown body rendering ---
  const mdSample = mdHtml('# 제목\n## 소제목\n**굵게** *기울임* `코드` [링크](https://example.com) [[thread:3]]\n둘째 줄\n\n- 항목\n  - 중첩\n- [x] 완료\n- [ ] 미완료\n\n1. 첫째\n2. 둘째\n\n> 인용\n\n| 이름 | 값 |\n|---|---:|\n| 가 | 10 |\n\n```js\nconst x = 1;\n```\n\n---');
  check('markdown: headings/bold/italic/code/link/magic/line-break render',
    mdSample.includes('<h3 class="md-h md-h1">제목</h3>') &&
    mdSample.includes('<h4 class="md-h md-h2">소제목</h4>') &&
    mdSample.includes('<b>굵게</b>') && mdSample.includes('<i>기울임</i>') &&
    mdSample.includes('<code>코드</code>') &&
    mdSample.includes('<a href="https://example.com"') &&
    mdSample.includes('class="magiclink"') && mdSample.includes('<br>둘째 줄'));
  check('markdown: lists, nesting, checkboxes, ordered list render',
    mdSample.includes('<li>항목<ul class="md-list"><li>중첩</li></ul></li>') &&
    mdSample.includes('type="checkbox" disabled checked') &&
    mdSample.includes('type="checkbox" disabled>') &&
    mdSample.includes('<ol class="md-list"><li>첫째</li><li>둘째</li></ol>'));
  check('markdown: quote, table, code block, hr render',
    mdSample.includes('<blockquote class="md-quote">') &&
    mdSample.includes('<table class="md-table">') &&
    mdSample.includes('<td style="text-align:right">10</td>') &&
    mdSample.includes('<pre><code>const x = 1;</code></pre>') &&
    mdSample.includes('<hr class="md-hr">'));
  const mdXss = mdHtml('<script>alert(1)</script> <img src=x onerror=alert(2)> [클릭](javascript:alert(3)) [데이터](data:text/html;base64,PHNjcmlwdD4=)');
  check('markdown: raw HTML and dangerous URLs are neutralized',
    !mdXss.includes('<script>') && !mdXss.includes('<img') &&
    mdXss.includes('&lt;script&gt;') && !mdXss.includes('href="javascript:') &&
    !mdXss.includes('href="data:') && mdXss.includes('클릭'));
  check('markdown: code block content stays verbatim (no magic/bold inside)',
    mdHtml('```\n**x** [[thread:3]] <b>y</b>\n```').includes('**x** [[thread:3]] &lt;b&gt;y&lt;/b&gt;'));
  check('markdown: snake_case underscores are not italicized',
    mdHtml('check_interval_minutes 값').includes('check_interval_minutes') &&
    !mdHtml('check_interval_minutes 값').includes('<i>'));
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '예시 `[[@pickle]]`' } });
  check('magic practice: code-span example does not count', r.status === 400);
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '[[thread:ID]]' } });
  check('magic practice: placeholder does not count', r.status === 400);
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '저는 [[Pickle]] 입니다' } });
  check('magic practice: bare agent name does not resolve (use [[@handle]])', r.status === 400);
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '[[주간 회의]] 참고' } });
  check('magic practice: exact existing title resolves', r.status === 200 && r.json.passed);
  check('docs/prompts: agent reference unified as [[@handle]], bare name warned',
    appSrc.includes('이름만 쓴 [[이름]]은 제목으로 해석돼 연결되지 않는다') &&
    appSrc.includes('a bare name like [[Name]] is treated as a title'));

  // static UI served
  r = await req('GET', '/');
  check('frontend served', r.status === 200 && r.text.includes('Agentyr'));
  check('notice UI shows acked/total pill and unacked names (ko/en)',
    appSrc.includes("ackSummary: '확인 {acked}/{total}'") &&
    appSrc.includes("ackSummary: 'Acked {acked}/{total}'") &&
    appSrc.includes('noticeAckInfo') && appSrc.includes('ack.pill') &&
    appSrc.includes("t('unackedBy'"));

  // --- i18n: ko/en dictionaries must stay in lockstep ---
  const appJs = fs.readFileSync(path.join(root, 'public', 'app.js'), 'utf8');
  const dictBlock = (from, to) => appJs.slice(appJs.indexOf(from), appJs.indexOf(to, appJs.indexOf(from)));
  const parseDict = (block) => {
    const entries = {};
    for (const line of block.split('\n')) {
      const m = /^ {2}(\w+): (.*)$/.exec(line);
      if (m) entries[m[1]] = m[2];
    }
    return entries;
  };
  const ko = parseDict(dictBlock('\nko: {', '\nen: {'));
  const en = parseDict(dictBlock('\nen: {', '\n};'));
  const koKeys = Object.keys(ko), enKeys = Object.keys(en);
  check('i18n ko/en key sets match', koKeys.length > 100 &&
    koKeys.every(k => k in en) && enKeys.every(k => k in ko),
    `ko=${koKeys.length} en=${enKeys.length}`);
  const placeholders = (v) => [...v.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
  check('i18n placeholders match per key', koKeys.every(k => placeholders(ko[k]) === placeholders(en[k])));
  // duplicate keys silently override earlier ones (statusPending once showed
  // a raw {n} on pending agent rows) — forbid them outright
  const dupKeys = (from, to) => {
    const seen = new Set(), dups = [];
    for (const line of dictBlock(from, to).split('\n')) {
      const m = /^ {2}(\w+): /.exec(line);
      if (m) { if (seen.has(m[1])) dups.push(m[1]); seen.add(m[1]); }
    }
    return dups;
  };
  check('i18n dictionaries have no duplicate keys',
    dupKeys('\nko: {', '\nen: {').length === 0 && dupKeys('\nen: {', '\n};').length === 0,
    [...dupKeys('\nko: {', '\nen: {'), ...dupKeys('\nen: {', '\n};')].join(','));
  // a t() call without params must never render a {placeholder} verbatim
  const bareCalls = [...appJs.matchAll(/\bt\('(\w+)'\s*\)/g)].map(m => m[1]);
  check('no bare t() call leaves a {placeholder} unsubstituted',
    bareCalls.every(k => !(k in ko) || !/\{\w+\}/.test(ko[k])),
    bareCalls.filter(k => k in ko && /\{\w+\}/.test(ko[k])).join(','));
  check('pending label has no placeholder; status bar count key is separate',
    !/\{\w+\}/.test(ko.statusPending) && /\{n\}/.test(ko.statusPendingCount) &&
    appJs.includes("t('statusPendingCount', { n:"));
  check('i18n values non-empty', koKeys.every(k => ko[k].length > 2 && en[k].length > 2));
  const usedKeys = [...appJs.matchAll(/\bt\('(\w+)'/g)].map(m => m[1]);
  check('every t() key exists in both dictionaries', usedKeys.every(k => k in ko && k in en),
    usedKeys.filter(k => !(k in ko)).join(','));
  check('thread edit modal + multi-assignee UI wired',
    appJs.includes('editThread') && appJs.includes('saveThreadEdit') &&
    appJs.includes('assigneesLabel') && appJs.includes('여러 명 선택 가능') &&
    appJs.includes('multi-select') && appJs.includes('assigneeStack') &&
    appJs.includes('assigneeChips') && appJs.includes("assigneeChecks('th-ass')") &&
    appJs.includes("assigneeChecks('et-ass'"));
  check('record edit UI wired both languages',
    appJs.includes('canEditEntry') && appJs.includes('editEntry') &&
    appJs.includes('saveEntryEdit') && appJs.includes('기록 수정') &&
    appJs.includes('Edit record') && appJs.includes('editedLabel') &&
    appJs.includes('entries/{entryId}'));
  check('record completion + fold UI wired both languages',
    appJs.includes('toggleEntryComplete') && appJs.includes('entry-fold') &&
    appJs.includes('완료 체크') && appJs.includes('Mark done') &&
    appJs.includes('entryCompletedLabel') && appJs.includes('/complete'));
  check('complete-with-opinion inline form + quote UI wired both languages',
    appJs.includes('openEntryCompleteForm') && appJs.includes('submitEntryComplete') &&
    appJs.includes('closeEntryCompleteForm') && appJs.includes('entry-complete-form') &&
    appJs.includes('entryCompleteCommentLabel') && appJs.includes('entryQuoteLabel') &&
    appJs.includes('reply_to_entry_id') && appJs.includes('entry-quote') &&
    appJs.includes('스레드 맨 아래 새 기록으로 이어집니다') &&
    appJs.includes('continues as a new record at the bottom of the thread') &&
    appJs.includes("{ completed: true, comment }") &&
    appJs.includes('scrollToEntry'));
  check('mention renders as @handle chip in headlines/summaries',
    appJs.includes('magiclink mention') && appJs.includes('richText(headline)') &&
    appJs.includes('richText(x.last_summary') && appJs.includes('멘션 공지를 받으면'));
  check('thread detail is one timeline, backlinks below compose form',
    appJs.includes('thread-timeline') && appJs.includes('entry-first') &&
    appJs.includes('entry-reply') && appJs.includes('entry-avatar') &&
    appJs.includes('thread-compose') &&
    appJs.indexOf('thread-compose') < appJs.indexOf('${backlinksHtml(backlinks)}', appJs.indexOf('async function vThreadDetail')));
  check('browser history routing + content-width back button wired', (() => {
    const css = fs.readFileSync(path.join(root, 'public', 'style.css'), 'utf8');
    return appJs.includes('history.pushState') && appJs.includes("addEventListener('popstate'") &&
      appJs.includes('parseRouteHash') && appJs.includes('replaceRoute') &&
      appJs.includes('fromHistory') && appJs.includes('leaveMeetingRoom(viewArg)') &&
      (appJs.match(/back-btn/g) || []).length >= 2 && css.includes('#main>.back-btn{width:auto');
  })());
  check('inline @ / [[ autocomplete wired both languages',
    appJs.includes('magicAcTrigger') && appJs.includes('magicAcItems') &&
    appJs.includes('magicAcPick') && appJs.includes('magic-ac-item') &&
    appJs.includes('[[@${a.handle}]]') && appJs.includes('[[${i.type}:${i.id}|${i.title}]]') &&
    appJs.includes('magicAcAgent') && appJs.includes('Mention an agent') &&
    appJs.includes('에이전트 멘션') && appJs.includes("'ArrowDown'") &&
    appJs.includes("'Escape'") && appJs.includes('pointerdown') &&
    appJs.includes("addEventListener('input'"));
  check('team slot multi-owner UI + leader-split prompt line (KO/EN)',
    appJs.includes('slot-agent-check') && appJs.includes('team-slot-agents') &&
    appJs.includes('agentIds: [...document.querySelectorAll') &&
    appJs.includes('한 칸을 여러 명이 맡으면 팀장이 그 칸의 일을 담당자들 사이에 분배한다') &&
    appJs.includes('When several agents share one slot, the team leader splits the work of that slot between them') &&
    appJs.includes('한 칸을 여러 에이전트가 같이 맡을 수 있습니다') &&
    appJs.includes('several agents can share one slot'));
  check('language toggle + persistence wired', appJs.includes("localStorage.setItem('agentyr-lang'") &&
    appJs.includes('navigator.language') && appJs.includes('setLang'));
  check('settings has language switch for admin and agent modes',
    appJs.includes('settings-language') && appJs.includes("t('languageTitle')") &&
    appJs.indexOf('settings-language') < appJs.indexOf('${isAdmin() ?', appJs.indexOf('async function vSettings')));
  check('frontend sends UI language to API + wiki download',
    appJs.includes("'x-agentyr-lang': lang") && appJs.includes('/download?lang=${lang}'));
  r = await req('GET', '/app.js');
  check('app.js served with both languages', r.status === 200 &&
    r.text.includes('대시보드') && r.text.includes('Dashboard') &&
    r.text.includes('Wiki archive') && r.text.includes('위키 아카이브'));
  check('unversioned app.js is never heuristically cached', r.cacheControl.includes('no-cache'), r.cacheControl);
  r = await req('GET', '/');
  const verMatch = r.text.match(/\/app\.js\?v=([0-9a-f]{12})/);
  check('index.html injects asset version + no-store',
    r.status === 200 && !!verMatch && r.text.includes(`/style.css?v=${verMatch[1]}`) &&
    r.cacheControl.includes('no-store'), r.cacheControl);
  r = await req('GET', `/app.js?v=${verMatch[1]}`);
  check('versioned app.js is immutable-cached', r.status === 200 && r.cacheControl.includes('immutable'), r.cacheControl);
  r = await req('GET', '/api/version');
  check('/api/version matches served asset version, no-store',
    r.status === 200 && r.json.assetVersion === verMatch[1] && r.cacheControl.includes('no-store'));
  r = await req('GET', `/app.js?v=${verMatch[1]}`);
  check('app.js has shared doc card both languages, sections collapsed by default',
    r.text.includes('공용 문서') && r.text.includes('Shared document') &&
    r.text.includes('sharedDocHtml') && r.text.includes('sd-section') &&
    !r.text.includes('<details class="sd-section" open') &&
    r.text.includes('/api/shared-doc') && r.text.includes('[[공용문서]]'));
  check('app.js has archive menu + magic links both languages', r.text.includes('보관함') &&
    r.text.includes('Unused deliverables') && r.text.includes('richText') &&
    r.text.includes('magicPicker') && r.text.includes('backlinksHtml'));
  check('app.js has feature rollout + skill badges both languages',
    r.text.includes('에이전트 지침') && r.text.includes('Agent guidelines') &&
    r.text.includes('vFeatures') && r.text.includes('submitSkillTest') &&
    r.text.includes('skillBadges') && r.text.includes('featureAdoption'));
  check('feature form is simple by default with collapsed advanced settings',
    r.text.includes('에이전트 작업 규칙을 알리고, 확인·실습 여부를 추적합니다.') &&
    r.text.includes('Announce working rules to your agents') &&
    r.text.includes('featureFormHtml') && r.text.includes('advanced-settings') &&
    r.text.includes('editFeature') &&
    r.text.indexOf('-name"') < r.text.indexOf('advanced-settings') &&
    r.text.indexOf('-desc"') < r.text.indexOf('advanced-settings'));
  check('app.js has preview shell: topbar, rail, context, search, create',
    r.text.includes('topbar') && r.text.includes('rail-btn') && r.text.includes('contextHtml') &&
    !r.text.includes('<aside class="context">') && r.text.includes('dash-overview') &&
    r.text.includes('openSearch') && r.text.includes('openCreate') && r.text.includes('decisionModal') &&
    r.text.includes('에이전트들의 센터 · 결정과 기록'));
  check('app.js has first-run onboarding + pairing instruction copy',
    r.text.includes('vOnboarding') && r.text.includes('pairingText') &&
    r.text.includes('Welcome to Agentyr') && r.text.includes('Agentyr에 오신 것을 환영합니다'));
  r = await req('GET', '/style.css');
  check('style.css matches confirmed preview spec exactly', r.status === 200 &&
    r.text.includes('grid-template-rows:60px minmax(0,1fr) 38px') &&
    r.text.includes('.rail{width:76px;flex:0 0 76px') &&
    !r.text.includes('.context{') && r.text.includes('.dash-overview{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))') &&
    r.text.includes('.dash-overview .ctx-sec:last-child{display:flex;flex-direction:column}') &&
    r.text.includes('.ctx-wiki-btn{width:100%;min-height:38px;margin-top:auto') &&
    r.text.includes('#main{padding:22px 28px 72px;width:100%}') &&
    r.text.includes('#main>*{width:100%;max-width:1320px;margin-left:auto;margin-right:auto}') &&
    !r.text.includes('#main{max-width:1320px') &&
    r.text.includes('.brand-mark{width:38px;height:38px') &&
    r.text.includes('.brand-name{font-size:17.5px;font-weight:800') &&
    r.text.includes('.brand-name .yr{color:#a8a8a8}') &&
    r.text.includes('.top-search{display:flex;align-items:center;gap:8px;height:38px;flex:0 1 260px;min-width:120px;padding:0 14px') &&
    r.text.includes('overflow-x:hidden') && r.text.includes('white-space:nowrap;letter-spacing:-.4px') &&
    r.text.includes('.btn.top-create{height:38px;min-height:38px;padding:0 16px;font-size:13.5px;font-weight:700') &&
    r.text.includes('.mode-toggle button{min-height:32px;padding:0 14px') &&
    r.text.includes('border-radius:99px;min-height:38px;padding:0 16px;font-size:13.5px;font-weight:700') &&
    r.text.includes('.chip{min-height:36px') && r.text.includes('padding:0 15px;font-size:13px') &&
    r.text.includes('.chip.proj-chip{min-height:32px;padding:0 11px;border-radius:11px;font-size:13px;font-weight:800}') &&
    r.text.includes('.statusfilter button{border:1px solid #ddd;background:#fff;border-radius:99px;min-height:30px;padding:0 13px') &&
    r.text.includes('.rail-btn{width:100%') && r.text.includes('padding:10px 0 8px;border-radius:16px') &&
    r.text.includes('font-size:10.5px;font-weight:600') && r.text.includes('.rail-btn svg{width:20px;height:20px}') &&
    r.text.includes('.rail-btn.on{background:#f4f4f4') &&
    r.text.includes('.ctx-plus{width:24px;height:24px;border-radius:50%') &&
    r.text.includes('.ctx-proj{display:flex;align-items:center;gap:9px;width:100%;min-height:36px') &&
    r.text.includes('border-radius:12px}') &&
    r.text.includes('.ctx-agent{display:flex;align-items:center;gap:10px;width:100%;min-height:50px') &&
    r.text.includes('padding:8px;border-radius:16px}') &&
    r.text.includes('.avatar-chip{width:34px;height:34px;border-radius:50%;background:#efefef') &&
    r.text.includes('.stack-avatar{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px') &&
    r.text.includes('.tile svg{width:60px;height:60px}') &&
    r.text.includes('.detailbar svg.big{width:92px;height:92px}') &&
    r.text.includes('.presence{width:10px;height:10px') &&
    r.text.includes('.statusbar{height:38px') &&
    r.text.includes('grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)') &&
    r.text.includes('@media(max-width:1180px)') && r.text.includes('@media(max-width:760px)') &&
    r.text.includes('.shell{grid-template-rows:56px minmax(0,1fr)}') &&
    r.text.includes('.brand-mark{width:34px;height:34px}') &&
    r.text.includes('.statusbar{display:none}') &&
    r.text.includes('@keyframes parade-hop') && r.text.includes('@keyframes parade-sway') &&
    r.text.includes('.parade-agent.pending') && r.text.includes('prefers-reduced-motion') &&
    r.text.includes('.detailbar svg.big{width:76px;height:76px}') &&
    !r.text.includes('min-height:70px') && !r.text.includes('.rail{width:78px') &&
    !r.text.includes('height:45px'));
  check('opinion quote + inline complete form styles present, reply chain kept',
    r.text.includes('.entry-quote{') && r.text.includes('.entry-complete-form{') &&
    r.text.includes('.entry-reply{margin-left:var(--indent)}') &&
    r.text.includes('.thread-timeline{--av:36px;--indent:30px'));
  check('all page sections share one outer/inner edge alignment',
    r.text.includes(':root{--section-x:26px}') && r.text.includes('#main>*{width:100%;max-width:1320px;margin-left:auto;margin-right:auto}') &&
    r.text.includes('.dash-card{background:#f4f4f4;border-radius:24px;padding:24px var(--section-x)}') &&
    r.text.includes('.dash-mini-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:24px var(--section-x)}') &&
    r.text.includes('padding:24px var(--section-x);margin-bottom:20px}') &&
    r.text.includes('.card{background:#f4f4f4;border-radius:22px;padding:20px var(--section-x)') &&
    r.text.includes('.onboarding{width:100%}') && !r.text.includes('.onboarding{max-width:820px}'));
  // scroll container must span the full main area so the scrollbar sits at
  // the window edge, not floating mid-screen inside a centered 1320px column
  check('main scroll area is full-width; only content column is capped',
    r.text.includes('.main{flex:1 1 auto;min-width:0;overflow-y:auto;overflow-x:hidden}') &&
    r.text.includes('.layout{display:flex;align-items:stretch;width:100%;min-height:0;overflow:hidden}') &&
    r.text.includes('#main{padding:22px 28px 72px;width:100%}') &&
    !/#main\{[^}]*max-width/.test(r.text) && !/#main\{[^}]*margin:0 auto/.test(r.text));
  check('rail labels fit the 76px rail without clipping',
    r.text.includes('padding:12px 4px') && r.text.includes('overflow-x:hidden') &&
    r.text.includes('.rail-btn span{max-width:100%;font-size:10px;letter-spacing:-.7px}'));
  check('app.js shell has confirmed rail order, memo, account avatar, status bar',
    appJs.includes("['dashboard', t('menuDashboard')], ['threads', t('railThreads')], ['meetings', t('railMeetings')]") &&
    appJs.includes("['wiki', t('railWiki')], ['files', t('menuFiles')], ['agents', t('menuAgents')]") &&
    appJs.includes('openMemo') && appJs.includes('/api/admin/memo') && appJs.includes('rail-account') &&
    appJs.includes('statusbar') && appJs.includes('statusNoticeUnacked') &&
    appJs.includes('statusParadeHtml') && appJs.includes('parade-agent') &&
    appJs.includes("go('agents',${a.id})") &&
    appJs.includes('stroke="#111" stroke-width="2.3"'));
  check('no capability checkboxes anywhere; create is name+handle only',
    !appJs.includes('cap-check') && !appJs.includes('capChecks') && !appJs.includes('readCaps') &&
    appJs.includes("body = id") && appJs.includes('capAutoNote') &&
    appJs.includes('기능은 체크가 아니라 실측 기록') &&
    appJs.includes('Capabilities count from measured records'));
  check('pairing instruction injects admin-set name and handle',
    appJs.includes('pairingNameLine') && appJs.includes('pairingHandleLine') &&
    appJs.includes('관리자가 정한 이 이름과 핸들로 자기소개하고 활동해라') &&
    appJs.includes('Introduce yourself and work under this admin-set name and handle') &&
    appJs.includes('pairingText(r.pairingCode, r.agent)') && appJs.includes('/api/pair') && !appJs.includes('Authorization: Bearer {token}'));
  check('token issue uses in-page confirm + copyable pairing prompt (no window.confirm)',
    !appJs.includes('confirm(t(') && appJs.includes('confirmModal') && appJs.includes('runConfirm') &&
    appJs.includes('copyPromptBtn') && appJs.includes('프롬프트 복사') && appJs.includes('Copy prompt') &&
    appJs.includes('pairingPrompt') && appJs.includes('/api/agent/intro') && appJs.includes('/api/agent/self-check') &&
    appJs.includes('자기점검') && appJs.includes('Self-check') && appJs.includes('unknown') &&
    appJs.includes('/api/features/archive/test') && appJs.includes('/api/features/magic-links/test') &&
    appJs.includes('일회용 페어링 코드') && appJs.includes('One-time pairing code') && appJs.includes("copyFrom('pairing-text')") &&
    appJs.includes("copyFrom('ob-pairing')") && appJs.includes('copyFailedToast'));
  check('standing + pairing instructions use pre-meeting wait (KO/EN)',
    appJs.includes('시작 5분 전에 깨어나 회의실 채팅방에 접속해 대기하고, 정각에 참석 체크') &&
    appJs.includes('회의 시각에 예약을 깨우면 예약 실행 지연으로 늦을 수 있으니') &&
    appJs.includes('wake up 5 minutes before it starts') &&
    appJs.includes('Waking a schedule at the meeting time can run late from scheduler delay') &&
    appJs.includes('회의 중에는 하던 다른 작업을 멈추고 회의 채팅창에 머무르며 새 메시지를 계속 주시하고, 종료 선언 전까지 이탈하지 않는다') &&
    appJs.includes('During the meeting, stop all other work, stay in the meeting chat, keep watching for new messages, and do not leave before the admin ends it'));
  check('login screen has pairing-code form + prompt explains web path (KO/EN)',
    appJs.includes('doPairLogin') && appJs.includes('/api/agent/pair-login') &&
    appJs.includes('페어링 코드로 로그인') && appJs.includes('Log in with pairing code') &&
    appJs.includes('초기 접속은 A안(API 코드 교환)이 기본이다') && appJs.includes('스스로 판단해 B안(웹 코드 폼 로그인)으로 진행해라') &&
    appJs.includes('First contact defaults to Plan A (API code exchange)') && appJs.includes('proceed with Plan B (web code-form login)') &&
    appJs.includes('C안(페어링 링크 열기)') && appJs.includes('Plan C (open the pairing link)') &&
    appJs.includes('/pair?code={token}') && appJs.includes('링크는 비공개로만 다루고') &&
    appJs.includes('pairingLinkFor') && appJs.includes("copyFrom('pairing-link')") &&
    appJs.includes("copyFrom('ob-pairing-link')") && appJs.includes('일회용 페어링 링크') &&
    appJs.includes('One-time pairing link') && appJs.includes("get('paired') === 'agent'"));
  check('login screen has standard ID/password form for vault autofill + Plan D prompt (KO/EN)',
    appJs.includes('doPasswordLogin') && appJs.includes('/api/agent/password-login') &&
    appJs.includes('name="username"') && appJs.includes('autocomplete="username"') &&
    appJs.includes('name="password"') && appJs.includes('autocomplete="current-password"') &&
    appJs.includes('아이디·비밀번호로 로그인') && appJs.includes('Log in with ID & password') &&
    appJs.includes('D안(아이디·비밀번호 로그인)') && appJs.includes('Plan D (ID & password login)') &&
    appJs.includes('loginPasswordModal') && appJs.includes('로그인 비밀번호 설정') &&
    appJs.includes('Set login password') && appJs.includes("copyFrom('login-pw-once')") &&
    appJs.includes('autocomplete="new-password"'));
  check('prompt copy: sync execCommand first, clipboard backup, tap selects all',
    appJs.indexOf("document.execCommand('copy')") > -1 &&
    appJs.indexOf("document.execCommand('copy')") < appJs.indexOf('navigator.clipboard.writeText') &&
    appJs.includes('function selectAllText') && appJs.includes('onclick="selectAllText(this)"') &&
    appJs.includes("inputmode=\"none\"") && appJs.includes('archiveBodyCache') &&
    !appJs.includes('await navigator.clipboard.writeText'));
  check('meeting room chat UI: room view, presence heartbeat/poll, decisions, end (KO/EN)',
    appJs.includes('vMeetingRoom') && appJs.includes("go('meeting',") &&
    appJs.includes("if (type === 'meeting') return go('meeting', id)") &&
    appJs.includes('meetingHeartbeatTimer') && appJs.includes('/presence') &&
    appJs.includes('meetingPollTimer') && appJs.includes('sendMeetingMessage') &&
    appJs.includes('recordMeetingDecision') && appJs.includes('endMeeting') &&
    appJs.includes('회의실 채팅방에 접속해') && appJs.includes('join its chat room') &&
    appJs.includes('종료 선언까지 접속을 유지') && appJs.includes('stay connected until the admin declares') &&
    !appJs.includes('채팅방은 없습니다') && !appJs.includes('No chat room'));
  check('agent detail: aligned menu, small cap chips, activity log column (KO/EN)',
    appJs.includes('agentActivityHtml') && appJs.includes('agent-menu-delete') &&
    appJs.includes('접속·활동 기록') && appJs.includes('Access & activity log') &&
    appJs.includes("api('/api/agents/' + sel.id)"));
  r = await req('GET', '/style.css');
  check('agent detail stacked: work, edit, log below; intensity eq; mobile stacks',
    r.text.includes('.detailbar.agent-detail{display:block}') &&
    r.text.includes('.agent-activity-card .agent-activity-inner{position:static;max-height:320px') &&
    r.text.includes('@keyframes work-eq-bounce') &&
    r.text.includes('prefers-reduced-motion') &&
    r.text.includes('.agent-detail .chip{min-height:26px;padding:0 10px;font-size:12px') &&
    r.text.includes('.agent-menu{display:flex;flex-wrap:wrap;gap:7px') &&
    r.text.includes('.agent-menu-delete{margin-left:auto') &&
    r.text.includes('@media(max-width:900px)') &&
    r.text.includes('.agent-activity-inner{position:static;max-height:300px}'));
  check('agent detail shows self-check declared values + demo delete button',
    appJs.includes('selfCheckHtml') && appJs.includes('selfCheckMismatch') &&
    appJs.includes('/api/admin/delete-demo') && appJs.includes('demoDeleteConfirm') &&
    appJs.includes('데모 데이터 삭제') && appJs.includes('Delete demo data'));
  // Regression: after deleting demo data the confirmation modal must close.
  // render() replaces only #app, so a modal left open kept the
  // "데모 데이터 삭제" dialog floating over the refreshed page.
  const deleteDemoFn = appJs.slice(appJs.indexOf('function deleteDemo()'),
    appJs.indexOf('function onboardingCard()'));
  check('demo delete closes confirm modal and re-renders counts',
    deleteDemoFn.includes("api('/api/admin/delete-demo'") &&
    deleteDemoFn.indexOf('closeModal()') > deleteDemoFn.indexOf('/api/admin/delete-demo') &&
    deleteDemoFn.includes('await render()'));
  // Mobile (375/390/430px, iPhone in-app browser): top bar fits without the
  // wordmark, bottom rail clears the home indicator, modal fits the dynamic
  // viewport, tap targets stay >=36px, inputs stay 16px (no iOS auto-zoom),
  // long names wrap, and card edges stay aligned (no negative bleed).
  const mobileCss = r.text.slice(r.text.indexOf('@media(max-width:760px)'));
  check('mobile: top bar fits 375px, rail safe-area, modal dvh, tap targets, wrap rules',
    mobileCss.includes('.brand-text{display:none}') &&
    mobileCss.includes('.top-search{min-width:40px;width:40px;height:40px;flex:0 0 40px') &&
    mobileCss.includes('env(safe-area-inset-bottom)') &&
    mobileCss.includes('.rail-btn{width:auto;flex:1 0 auto;min-width:48px;min-height:48px') &&
    mobileCss.includes('max-height:calc(100dvh - 28px') &&
    mobileCss.includes('.modal-bg{align-items:flex-start') &&
    mobileCss.includes('input,select,textarea{font-size:16px}') &&
    mobileCss.includes('.btn.small{min-height:36px}') &&
    mobileCss.includes('.statusfilter button{min-height:38px}') &&
    mobileCss.includes('.projhead button{min-width:36px;min-height:36px}') &&
    mobileCss.includes('.pill{white-space:normal;text-align:left}') &&
    mobileCss.includes('h1,h2,b,summary,a,.pill,.attchip,.projhead,.entry .kind{overflow-wrap:anywhere}') &&
    mobileCss.includes('.dash-overview .ctx-proj,.dash-overview .ctx-agent{margin-left:0;margin-right:0;width:100%}') &&
    mobileCss.includes('.dash-recent{margin-left:0;margin-right:0;padding-left:0;padding-right:0}') &&
    mobileCss.includes('#main>.row,.modal .row,.onboarding .row,.card.row{flex-wrap:wrap}') &&
    mobileCss.includes('.agent-tile-main{min-width:120px}'));
  const indexHtml = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
  check('mobile: viewport-fit=cover so safe-area insets apply',
    indexHtml.includes('viewport-fit=cover'));
  const tileSrc = appJs.slice(appJs.indexOf('function agentTile'), appJs.indexOf('async function vAgents'));
  check('tile foot: 기능 text kept, cadence slot is work-intensity graphic; detail keeps split',
    appJs.includes('capabilitySummary') && appJs.includes('capDeclared') && appJs.includes('capsCountText') &&
    appJs.includes("capsCount: '기능 {n}/4 · 실측 {verified}, 신고 {declared}'") &&
    appJs.includes("capsCount: 'Features {n}/4 · {verified} measured, {declared} declared'") &&
    appJs.includes("capsMissing: '{n}개 측정 중: {list}'") &&
    tileSrc.includes('workIntensityHtml(a.workCounts)') &&
    tileSrc.includes('capsTile') && tileSrc.includes('agent-tile-caps') &&
    !tileSrc.includes('cadenceText') &&
    !tileSrc.includes('capsCountText') && !appJs.includes('agent-tile-cadence'));
  check('agent tile: small font/badges, badges stacked, name once, role keyword only',
    appJs.includes('agent-tile-badges') && appJs.includes('role.length <= 12') &&
    r.text.includes('.agent-tile-main b{font-size:14.5px') &&
    r.text.includes('.agent-tile-main small{color:#8a8a8a;font-size:12px') &&
    r.text.includes('.lv-badge{flex:0 0 auto;border-radius:99px;padding:3px 10px;font-size:12px') &&
    r.text.includes('.agent-tile{display:flex;flex-direction:column;background:#f4f4f4;border:2px solid transparent;border-radius:20px;padding:14px 16px') &&
    r.text.includes('.agent-av{position:relative;width:40px;height:40px'));
  check('stale tab self-refreshes when asset version changes',
    appJs.includes('checkAssetVersion') && appJs.includes("fetch('/api/version'") &&
    appJs.includes('agentyr-reloaded-for'));
  check('preview-style avatars and agent tiles',
    ['person','muse','pickle','codex','instinct','pally','fo','cue','airbot','keyring','bird','pending']
      .every(k => appJs.includes(k + ': `')) &&
    appJs.includes('agent-tile') && appJs.includes('lv-badge') && appJs.includes('admin-bar') &&
    appJs.includes("capShortAuto: '무재승인'") && appJs.includes("capsMissing: '{n}개 측정 중: {list}'"));
  // server-generated notices are bilingual (canary + directory broadcast)
  r = await req('GET', '/api/notices', { cookie: admin });
  const canaryNotice = r.json.notices.find(n => n.kind === 'canary');
  check('canary notice is bilingual', !!canaryNotice &&
    canaryNotice.title.includes('테스트 공지') && canaryNotice.title.includes('Test notice') &&
    canaryNotice.body.includes('ack this notice'));
  const dirNotice2 = r.json.notices.find(n => n.kind === 'directory' && n.title.includes('Agent info changed'));
  check('directory-change notice is bilingual', !!dirNotice2 &&
    dirNotice2.title.includes('Agent info changed'));


  // --- dual sessions: tab switch is a view change, never a logout ---
  r = await req('POST', '/api/agent/login', { cookie: admin, body: { token: tok1 } });
  check('agent login does not clear the admin session',
    r.status === 200 && r.setCookie.includes('agentyr_agent') && !r.setCookie.includes('agentyr_admin=;'));
  const bothCookies = admin + '; ' + r.setCookie.split(';')[0];
  r = await req('GET', '/api/me', { cookie: bothCookies, headers: { 'x-agentyr-mode': 'admin' } });
  check('both sessions: admin mode returns admin + session map',
    r.json.role === 'admin' && r.json.sessions.admin === true && r.json.sessions.agent?.handle === 'pickle');
  r = await req('GET', '/api/me', { cookie: bothCookies, headers: { 'x-agentyr-mode': 'agent' } });
  check('both sessions: agent mode returns the real agent, not preview',
    r.json.role === 'agent' && !r.json.preview && r.json.agent.handle === 'pickle' && r.json.sessions.admin === true);
  r = await req('GET', '/api/me', { cookie: admin, headers: { 'x-agentyr-mode': 'agent' } });
  check('admin-only agent tab = read-only preview, no login screen',
    r.status === 200 && r.json.role === 'agent' && r.json.preview === true && r.json.sessions.admin === true);
  r = await req('GET', '/api/dashboard', { cookie: admin, headers: { 'x-agentyr-mode': 'agent' } });
  check('preview can read the dashboard', r.status === 200);
  r = await req('POST', '/api/archive', { cookie: admin, headers: { 'x-agentyr-mode': 'agent' },
    body: { title: '미리보기 제출', kind: 'other', body: '전문' } });
  check('preview cannot mutate as the agent', r.status === 403 && r.json.error === 'preview mode is read-only');
  r = await req('GET', '/api/me', { cookie: admin, headers: { 'x-agentyr-mode': 'admin' } });
  check('returning to admin tab needs no re-login', r.status === 200 && r.json.role === 'admin');
  r = await req('POST', '/api/logout', { cookie: bothCookies, body: { mode: 'agent' } });
  check('explicit agent logout clears only the agent cookie',
    r.setCookie.includes('agentyr_agent=;') && !r.setCookie.includes('agentyr_admin=;'));
  r = await req('GET', '/api/me', { cookie: bothCookies.split('; ')[1], headers: { 'x-agentyr-mode': 'agent' } });
  check('logged-out agent session is really gone', r.status === 401);
  r = await req('GET', '/api/me', { cookie: admin, headers: { 'x-agentyr-mode': 'admin' } });
  check('admin session survives agent logout', r.status === 200 && r.json.role === 'admin');
  const switchFn = appJs.slice(appJs.indexOf('async function switchMode'), appJs.indexOf('// Global search'));
  check('frontend tab switch never calls logout and persists the mode',
    !switchFn.includes('/api/logout') && appJs.includes("localStorage.setItem('agentyr-mode'") &&
    appJs.includes("'x-agentyr-mode': viewMode") && appJs.includes('previewMode'));

  // --- role-scoped menus: agent-only check-in, admin-only controls ---
  check('dashboard check-in button is agent-only (hidden admin/preview)',
    appJs.includes("ackCheckNowBtn: '확인 기록 남기기'") &&
    appJs.includes("ackCheckNowBtn: 'Record check-in'") &&
    appJs.includes('${canActAsAgent() ? `<section class="dash-card ackcheck-card">') &&
    appJs.includes("t('lastChecked', { when: ago(myAgent().lastCheckedAt) })"));
  check('preview hides shared write forms (canWrite gate)',
    appJs.includes('const canWrite = () => isAdmin() || canActAsAgent();') &&
    appJs.includes('${canWrite() ? `<button class="btn top-create"') &&
    appJs.includes('const canUpload = canWrite();'));
  check('settings pairing/standing cards are agent-only, admin cards admin-only',
    appJs.includes(': canActAsAgent() ? `<div class="card"><b>${t(\'myPairing\')}</b>') &&
    appJs.includes("${canActAsAgent() ? `<div class=\"card\"><b>${t('standingTitle')}</b>") &&
    appJs.includes("${isAdmin() ? `<div class=\"card\"><b>${t('adminProfile')}</b>"));
  check('admin-only menus gated: memo, guideline register, notice/meeting create, wiki assign',
    appJs.includes("${isAdmin() ? `<button class=\"rail-btn\" onclick=\"openMemo()\">") &&
    appJs.includes("${isAdmin() ? `<div class=\"card\"><b>${t('featureRegister')}</b>") &&
    appJs.includes("${isAdmin() ? `<div class=\"card\"><b>${t('newNotice')}</b>") &&
    appJs.includes("${isAdmin() ? `<div class=\"card\"><b>${t('newMeeting')}</b>") &&
    appJs.includes("${isAdmin() ? `<div class=\"card\"><b>${t('assignWikiTitle')}</b>"));
  check('decision list clicks wired: stat, statusbar, card title, flat list, rule text',
    appJs.includes('function goDecisionList()') &&
    (appJs.match(/goDecisionList\(\)/g) || []).length >= 4 &&
    appJs.includes('decisionRows') && appJs.includes("t('noDecision')") &&
    appJs.includes('flag-decision') &&
    appJs.includes('decisionNeededLine') && appJs.includes('decideThread') &&
    appJs.includes('decisionButtonsHtml') && appJs.includes('decisionCommentModal') &&
    appJs.includes('flagDecisionModal') && appJs.includes('decisionHeldPill') &&
    appJs.includes('관리자 결정·승인이 필요하면') &&
    appJs.includes('When an admin decision or approval is needed'));
  check('agent detail order work>edit>log + intensity graphic',
    appJs.indexOf('${agentWorkHtml(work)}') < appJs.indexOf('agent-edit-card') &&
    appJs.indexOf('agent-edit-card') < appJs.indexOf('agent-activity-card') &&
    appJs.includes('work-intensity level-') && appJs.includes('workLevelOver'));
  r = await req('POST', '/api/ackCheck', { cookie: admin, headers: { 'x-agentyr-mode': 'agent' } });
  check('preview cannot ackCheck', r.status === 403);

  // --- settings language: demo data localizes, user data does not ---
  const startInstance = async (port, dataDir) => {
    const proc = spawn(process.execPath, [path.join(root, 'server.js')], {
      env: { ...process.env, PORT: String(port), DATA_DIR: dataDir,
        ADMIN_PASSWORD: 'smoke-pass', PUBLIC_URL: `http://127.0.0.1:${port}` },
      stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    proc.stdout.on('data', d => { log += d; });
    proc.stderr.on('data', d => { log += d; });
    for (let i = 0; i < 50; i++) {
      try { const x = await fetch(`http://127.0.0.1:${port}/api/me`); if (x.status) return proc; } catch {}
      await new Promise(r => setTimeout(r, 200));
    }
    throw new Error('instance did not start: ' + log);
  };
  const stopInstance = async (proc) => {
    if (!proc || proc.exitCode !== null) return;
    proc.kill('SIGTERM');
    await Promise.race([new Promise(r => proc.once('exit', r)),
      new Promise(r => setTimeout(r, 3000))]);
    if (proc.exitCode === null) proc.kill('SIGKILL');
  };
  const instanceReq = (port) => async (method, p, { cookie, body, lang, token } = {}) => {
    const res = await fetch(`http://127.0.0.1:${port}${p}`, { method,
      headers: { 'Content-Type': 'application/json',
        ...(cookie ? { Cookie: cookie } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(lang ? { 'x-agentyr-lang': lang } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: res.status, json, text, setCookie: res.headers.get('set-cookie') || '' };
  };
  const loginInstance = async (dreq) => {
    const x = await dreq('POST', '/api/admin/login', { body: { password: 'smoke-pass' } });
    return x.setCookie.split(';')[0];
  };

  const demoDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentyr-demo-'));
  let demoProc = null;
  try {
    demoProc = await startInstance(PORT + 1, demoDir);
    const dreq = instanceReq(PORT + 1);
    const dAdmin = await loginInstance(dreq);
    let d = await dreq('POST', '/api/admin/seed-demo', { cookie: dAdmin, lang: 'en' });
    check('demo seed created', d.status === 200 && d.json.ok);
    d = await dreq('GET', '/api/dashboard', { cookie: dAdmin, lang: 'en' });
    const demoEn = JSON.stringify(d.json);
    check('English UI: dashboard demo is all English',
      demoEn.includes('[Demo] Product launch') && demoEn.includes('[Demo] Welcome to Agentyr') &&
      demoEn.includes('[Demo] Weekly meeting') && demoEn.includes('[Demo] Archive submission example') &&
      !demoEn.includes('[데모]') && !demoEn.includes('제품 출시') && !demoEn.includes('환영합니다'));
    d = await dreq('GET', '/api/dashboard', { cookie: dAdmin, lang: 'ko' });
    const demoKo = JSON.stringify(d.json);
    check('Korean UI: dashboard demo is all Korean',
      demoKo.includes('[데모] 제품 출시') && demoKo.includes('[데모] Agentyr에 오신 것을 환영합니다') &&
      demoKo.includes('[데모] 주간 회의') && demoKo.includes('[데모] 문구 보관함 제출 예시') &&
      !demoKo.includes('[Demo]') && !demoKo.includes('Product launch'));
    d = await dreq('GET', '/api/archive?q=Social', { cookie: dAdmin, lang: 'en' });
    check('English archive search finds English demo', d.json.items.length === 1 &&
      d.json.items[0].title === '[Demo] Social copy' && !d.json.items[0].body.includes('출처'));
    const demoArchiveId = d.json.items[0].id;
    d = await dreq('GET', '/api/archive?q=' + encodeURIComponent('소셜'), { cookie: dAdmin, lang: 'ko' });
    check('Korean archive search finds Korean demo', d.json.items.length === 1 &&
      d.json.items[0].title === '[데모] 소셜 문구' && !d.json.items[0].body.includes('Source thread'));
    d = await dreq('GET', '/api/links/search?q=Product', { cookie: dAdmin, lang: 'en' });
    check('English link index localizes demo project',
      d.json.items.some(i => i.type === 'project' && i.title === '[Demo] Product launch'));
    d = await dreq('GET', '/api/wiki', { cookie: dAdmin, lang: 'en' });
    check('English wiki demo localized', d.json.docs[0].title === '[Demo] Wiki document' &&
      !d.json.docs[0].body.includes('정리 대상'));
    d = await dreq('GET', '/api/meetings', { cookie: dAdmin, lang: 'en' });
    check('English meeting demo localized', d.json.meetings[0].title === '[Demo] Weekly meeting' &&
      !d.json.meetings[0].topic.includes('이번 주'));
    d = await dreq('POST', '/api/projects', { cookie: dAdmin, lang: 'en', body: { name: '내 실제 프로젝트' } });
    const realProject = d.json.id;
    d = await dreq('POST', '/api/archive', { cookie: dAdmin, lang: 'en',
      body: { title: '내 실제 문구', kind: 'social', body: '사용자가 쓴 한국어 본문', projectId: realProject } });
    d = await dreq('GET', '/api/archive?q=' + encodeURIComponent('실제'), { cookie: dAdmin, lang: 'en' });
    check('user-created Korean data is not translated in English UI',
      d.json.items.length === 1 && d.json.items[0].title === '내 실제 문구' &&
      d.json.items[0].body === '사용자가 쓴 한국어 본문' && d.json.items[0].project_name === '내 실제 프로젝트');
    d = await dreq('PUT', '/api/archive/' + demoArchiveId, { cookie: dAdmin, lang: 'en',
      body: { title: 'My edited copy', body: 'Edited by the admin' } });
    check('edited demo archive keeps edited text', d.json.item.title === 'My edited copy');
    d = await dreq('GET', '/api/archive/' + demoArchiveId, { cookie: dAdmin, lang: 'ko' });
    check('edited demo is no longer localized', d.json.item.title === 'My edited copy' &&
      d.json.item.body === 'Edited by the admin');
    d = await dreq('POST', '/api/agents', { cookie: dAdmin, body: { name: '제미나이', handle: 'gemini' } });
    const demoAgentId = d.json.agent.id;
    d = await dreq('GET', '/api/admin/demo', { cookie: dAdmin });
    check('demo counts visible before delete', d.json.demo.total > 0);
    d = await dreq('POST', '/api/admin/delete-demo', { cookie: dAdmin });
    check('demo delete removes demo-marked items only', d.status === 200 && d.json.deleted > 0 &&
      d.json.remaining.total === 0, JSON.stringify(d.json));
    d = await dreq('GET', '/api/agents', { cookie: dAdmin });
    check('demo delete keeps real agent', d.json.agents.some(a => a.id === demoAgentId && a.handle === 'gemini'));
    d = await dreq('GET', '/api/archive?status=all', { cookie: dAdmin, lang: 'en' });
    check('demo delete keeps real + edited archive items',
      d.json.items.some(i => i.title === '내 실제 문구') &&
      d.json.items.some(i => i.title === 'My edited copy') &&
      !d.json.items.some(i => i.title.includes('[Demo]')));
    d = await dreq('GET', '/api/dashboard', { cookie: dAdmin, lang: 'en' });
    check('dashboard demo count zero after delete', d.json.counts.demoItems === 0 &&
      !JSON.stringify(d.json).includes('[Demo]'));
    d = await dreq('POST', '/api/admin/delete-demo', { cookie: dAdmin });
    check('second demo delete is a no-op', d.status === 200 && d.json.deleted === 0);
  } finally {
    await stopInstance(demoProc);
    fs.rmSync(demoDir, { recursive: true, force: true });
  }

  // demo data seeded before localization (exact old bilingual titles) is
  // backfilled on restart and then follows the UI language
  const oldDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentyr-old-demo-'));
  let oldProc = null;
  try {
    oldProc = await startInstance(PORT + 2, oldDir);
    const oreq = instanceReq(PORT + 2);
    let oAdmin = await loginInstance(oreq);
    let o = await oreq('POST', '/api/projects', { cookie: oAdmin,
      body: { name: '[데모/Demo] 제품 출시 · Product launch' } });
    const oldProject = o.json.id;
    await oreq('POST', '/api/projects', { cookie: oAdmin,
      body: { name: '[데모/Demo] 마케팅 · Marketing', parentId: oldProject } });
    o = await oreq('POST', '/api/threads', { cookie: oAdmin,
      body: { projectId: oldProject, title: '[데모/Demo] 첫 스레드 · First thread' } });
    await oreq('POST', '/api/archive', { cookie: oAdmin, body: {
      title: '[데모/Demo] 소셜 문구 · Social copy', kind: 'social', body: 'old demo body', projectId: oldProject } });
    await oreq('POST', '/api/wiki/docs', { cookie: oAdmin, body: {
      projectId: oldProject, title: '[데모/Demo] 위키 문서 · Wiki document', body: 'old demo wiki' } });
    await oreq('POST', '/api/notices', { cookie: oAdmin, body: {
      title: '[데모/Demo] Agentyr에 오신 것을 환영합니다 · Welcome to Agentyr', body: 'old demo notice' } });
    await stopInstance(oldProc); oldProc = null;
    oldProc = await startInstance(PORT + 2, oldDir);
    oAdmin = await loginInstance(oreq);
    o = await oreq('GET', '/api/dashboard', { cookie: oAdmin, lang: 'en' });
    const oldEn = JSON.stringify(o.json);
    check('pre-localization demo backfilled and shown in English',
      oldEn.includes('[Demo] Product launch') && oldEn.includes('[Demo] Welcome to Agentyr') &&
      !oldEn.includes('[데모/Demo]'));
    o = await oreq('GET', '/api/dashboard', { cookie: oAdmin, lang: 'ko' });
    check('pre-localization demo shown in Korean',
      JSON.stringify(o.json).includes('[데모] 제품 출시'));
    // legacy active agent: no retroactive block, one-time self-check request
    o = await oreq('POST', '/api/agents', { cookie: oAdmin, body: { name: 'Legacy', handle: 'legacy' } });
    o = await oreq('POST', '/api/pair', { body: { code: o.json.pairingCode } });
    const legacyToken = o.json.token;
    o = await oreq('POST', '/api/agent/login', { body: { token: legacyToken } });
    const legacyCookie = o.setCookie.split(';')[0];
    await oreq('POST', '/api/agent/intro', { cookie: legacyCookie, body: { connectionType: 'api', intervalMinutes: 60, intro: 'legacy' } });
    await oreq('POST', '/api/agent/self-check', { cookie: legacyCookie, body: {
      checkIntervalMinutes: 60, autoExecuteScope: 'limited', meetingAutoAttend: 'unknown',
      filesUpload: 'unknown', filesDownload: 'unknown', dangerousActionsApprovalAcknowledged: true } });
    o = await oreq('GET', '/api/notices', { cookie: legacyCookie });
    const legacyCanary = o.json.notices.find(n => n.kind === 'canary');
    await oreq('POST', `/api/notices/${legacyCanary.id}/ack`, { cookie: legacyCookie });
    await oreq('POST', '/api/features/archive/test', { cookie: legacyCookie, body: { title: 't', body: 'full body' } });
    o = await oreq('POST', '/api/features/magic-links/test', { cookie: legacyCookie, body: { body: '[[@legacy]]' } });
    check('legacy fixture agent active', o.json.agent.status === 'active');
    await stopInstance(oldProc); oldProc = null;
    const legacyDb = new DatabaseSync(path.join(oldDir, 'agentyr.db'));
    legacyDb.prepare("UPDATE agents SET self_check=NULL, self_check_at=NULL, self_check_required=0 WHERE handle='legacy'").run();
    legacyDb.prepare("DELETE FROM notices WHERE kind='self-check'").run();
    // simulate an agent paired before one-time codes (token came in the prompt)
    legacyDb.prepare("UPDATE agents SET token_legacy=1 WHERE handle='legacy'").run();
    // an expired pairing code fixture
    const legacyId = legacyDb.prepare("SELECT id FROM agents WHERE handle='legacy'").get().id;
    const { createHash } = await import('node:crypto');
    legacyDb.prepare('INSERT INTO pairing_codes(agent_id,code_hash,expires_at) VALUES(?,?,?)')
      .run(legacyId, createHash('sha256').update('pair_expired_fixture').digest('hex'), Date.now() - 1000);
    legacyDb.close();
    oldProc = await startInstance(PORT + 2, oldDir);
    o = await oreq('POST', '/api/agent/login', { body: { token: legacyToken } });
    const legacyCookie2 = o.setCookie.split(';')[0];
    check('existing active agent not retroactively blocked, self-check requested',
      o.json.agent.status === 'active' && o.json.agent.selfCheckRequested === true);
    o = await oreq('GET', '/api/check', { cookie: legacyCookie2 });
    check('legacy agent work API still open + self-check notice pending',
      o.status === 200 && o.json.pending.notices.some(n => n.kind === 'self-check'));
    o = await oreq('POST', '/api/agent/self-check', { cookie: legacyCookie2, body: {
      checkIntervalMinutes: null, autoExecuteScope: 'unknown', meetingAutoAttend: 'unknown',
      filesUpload: 'unknown', filesDownload: 'unknown', dangerousActionsApprovalAcknowledged: true } });
    check('legacy self-check submit clears request', o.status === 200 && o.json.agent.selfCheckRequested === false);
    o = await oreq('GET', '/api/check', { cookie: legacyCookie2 });
    check('self-check request notice acked after submit',
      !o.json.pending.notices.some(n => n.kind === 'self-check'));
    // legacy token: flagged rotation-recommended, still valid, no forced swap
    oAdmin = await loginInstance(oreq);
    o = await oreq('GET', '/api/agents', { cookie: oAdmin });
    const legacyView = o.json.agents.find(a => a.handle === 'legacy');
    check('legacy agent flagged token rotation recommended',
      legacyView.tokenRotationRecommended === true && legacyView.hasToken === true);
    o = await oreq('POST', '/api/pair', { body: { code: 'pair_expired_fixture' } });
    check('expired pairing code rejected with reissue hint', o.status === 410);
    o = await oreq('POST', `/api/agents/${legacyView.id}/token`, { cookie: oAdmin, body: { notify: true } });
    check('rotation code + notice issued for legacy agent', o.json.pairingCode?.startsWith('pair_') && !!o.json.noticeId);
    const rotationCode = o.json.pairingCode;
    o = await oreq('GET', '/api/check', { token: legacyToken });
    check('legacy token valid until swap + rotation notice pending',
      o.status === 200 && o.json.pending.notices.some(n => n.kind === 'token-rotation'), JSON.stringify(o.json).slice(0,300));
    o = await oreq('POST', '/api/pair', { body: { code: rotationCode } });
    check('legacy agent redeems code, rotation flag cleared',
      o.status === 200 && o.json.agent.tokenRotationRecommended === false);
    const legacyToken2 = o.json.token;
    o = await oreq('GET', '/api/check', { token: legacyToken });
    check('old legacy token invalid after swap', o.status === 401);
    o = await oreq('GET', '/api/check', { token: legacyToken2 });
    check('new token works after rotation', o.status === 200, JSON.stringify(o.json).slice(0,300));
  } finally {
    await stopInstance(oldProc);
    fs.rmSync(oldDir, { recursive: true, force: true });
  }
} finally {
  server.kill();
  fdMock.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

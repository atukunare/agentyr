// End-to-end smoke test: boots the server on a temp port/data dir and
// asserts the full pairing -> work flow. Run: node scripts/smoke-test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 18987;
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentyr-test-'));
let pass = 0, fail = 0;
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${extra}`); }
}
async function req(method, p, { token, cookie, body, headers } = {}) {
  const r = await fetch(BASE + p, { method,
    headers: { 'Content-Type': 'application/json', ...(headers || {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text, setCookie: r.headers.get('set-cookie') || '' };
}

const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env,
  PORT: String(PORT), DATA_DIR: dataDir, ADMIN_PASSWORD: 'test-password' }, stdio: ['ignore', 'pipe', 'pipe'] });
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

  // create two agents
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Pickle', handle: 'pickle', role: '수집',
    avatar: 'cat', capabilities: ['periodic', 'autoExecute', 'meeting', 'files'] } });
  check('create agent returns token once', r.status === 201 && r.json.token?.startsWith('ag_'));
  const tok1 = r.json.token, agent1 = r.json.agent.id;
  check('new agent is pending, Lv.4', r.json.agent.status === 'pending' && r.json.agent.level === 4);
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Dot', handle: 'dot', avatar: 'owl',
    capabilities: ['periodic', 'autoExecute'] } });
  const tok2 = r.json.token, agent2 = r.json.agent.id;

  // onboarding gate
  r = await req('GET', '/api/check', { token: tok1 });
  check('pending agent /api/check -> 403 Onboarding incomplete',
    r.status === 403 && r.json.error === 'Onboarding incomplete', JSON.stringify(r.json));
  r = await req('GET', '/api/threads', { token: tok1 });
  check('pending agent work endpoint -> 403', r.status === 403);
  r = await req('POST', '/api/agent/intro', { token: tok1, body: { connectionType: 'api', intervalMinutes: 30,
    quietHours: '23:00-08:00', intro: '수집 담당', capabilities: ['periodic', 'autoExecute', 'meeting', 'files'] } });
  check('intro saved but still pending (canary not acked)', r.json.agent.status === 'pending' && r.json.agent.introDone);
  r = await req('GET', '/api/notices', { token: tok1 });
  const canary = r.json.notices.find(n => n.kind === 'canary');
  check('canary test notice exists for agent', !!canary);
  r = await req('POST', `/api/notices/${canary.id}/ack`, { token: tok1 });
  check('canary ack alone -> still pending (skill tests left)', r.json.agent.status === 'pending' &&
    r.json.agent.skillsRequired && !r.json.agent.onboarding.archiveTest);
  r = await req('GET', '/api/check', { token: tok1 });
  check('pending 403 lists remaining skill steps', r.status === 403 &&
    r.json.detail.includes('archive practice') && r.json.detail.includes('magic-link practice'));
  // archive practice: summary-only (empty body) rejected, full body passes
  r = await req('POST', '/api/features/archive/test', { token: tok1, body: { title: '테스트', body: '' } });
  check('archive practice without full body rejected', r.status === 400);
  r = await req('POST', '/api/features/archive/test', { token: tok1,
    body: { title: '[테스트] 보관함 연습', kind: 'social', body: '복사해서 쓸 전문 예시입니다. 출처 [[@pickle]]' } });
  check('archive practice passes (marked test item)', r.status === 201 && r.json.passed && r.json.isTest);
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
  check('magic practice passes -> onboarding complete -> active',
    r.status === 200 && r.json.passed && r.json.agent.status === 'active');
  check('skill badges do not change Lv.4', r.json.agent.level === 4);
  r = await req('GET', '/api/me', { cookie: admin });
  check('first agent active -> first-run onboarding done, not forced again',
    r.json.onboarding.done === true && r.json.onboarding.needed === false);
  r = await req('GET', '/api/check', { token: tok1 });
  check('active agent /api/check ok with hasNewWork', r.status === 200 && 'hasNewWork' in r.json);

  // web-login path for agent2
  r = await req('POST', '/api/agent/login', { body: { token: tok2 } });
  check('agent web login ok', r.status === 200);
  const agent2Cookie = r.setCookie.split(';')[0];
  await req('POST', '/api/agent/intro', { cookie: agent2Cookie, body: { connectionType: 'web', intervalMinutes: 60, intro: '웹 에이전트' } });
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

  // notice + ack + ackCheck
  r = await req('POST', '/api/notices', { cookie: admin, body: { title: '주간 공지', body: '확인 부탁' } });
  const noticeId = r.json.id;
  r = await req('GET', '/api/check', { token: tok1 });
  check('unacked notice shows in /api/check', r.json.counts.notices >= 1);
  r = await req('POST', `/api/notices/${noticeId}/ack`, { token: tok1 });
  check('notice ack ok', r.status === 200);
  r = await req('POST', '/api/ackCheck', { token: tok1 });
  check('ackCheck records lastCheckedAt', r.status === 200 && !!r.json.lastCheckedAt);

  // project / thread / report rules / decision flow
  r = await req('POST', '/api/projects', { cookie: admin, body: { name: 'SkipWaitlist' } });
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
  r = await req('GET', '/api/dashboard', { cookie: admin });
  check('dashboard recent updates link to thread', r.json.recent.some(e => e.thread_id === thread));
  check('dashboard board data for preview layout', Array.isArray(r.json.projects) &&
    r.json.projects.some(p => typeof p.thread_count === 'number' && typeof p.decision_count === 'number') &&
    Array.isArray(r.json.notices) && Array.isArray(r.json.decisionThreads) &&
    Array.isArray(r.json.upcomingMeetings) && typeof r.json.wikiCounts.fresh === 'number' &&
    typeof r.json.counts.activeProjects === 'number' && typeof r.json.counts.noticeUnacked === 'number' &&
    typeof r.json.counts.featureUnacked === 'number' && typeof r.json.counts.pendingAgents === 'number');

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
  r = await req('PUT', `/api/meetings/${meeting}`, { cookie: admin, body: { minutes: '결정: 계속 진행' } });
  check('minutes saved', r.status === 200);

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

  // files
  const content = Buffer.from('hello agentyr').toString('base64');
  r = await req('POST', '/api/files', { token: tok1, body: { name: 'note.txt', mime: 'text/plain', projectId: proj, contentBase64: content } });
  const fileId = r.json.id;
  check('agent with files capability uploads', r.status === 201);
  r = await req('GET', `/api/files/${fileId}/download`, { cookie: admin });
  check('admin downloads agent file', r.status === 200 && r.text === 'hello agentyr');
  r = await req('POST', '/api/files', { token: tok2, body: { name: 'x.txt', contentBase64: content } });
  check('agent without files capability blocked', r.status === 403);

  // rename -> broadcast to ALL agents + history
  r = await req('PUT', `/api/agents/${agent1}`, { cookie: admin, body: { name: 'Pickle Prime' } });
  check('agent renamed', r.json.agent.name === 'Pickle Prime');
  r = await req('GET', '/api/notices', { token: tok2 });
  const dirNotice = r.json.notices.find(n => n.kind === 'directory' && n.affected?.id === agent1);
  check('second agent sees directory-change broadcast', !!dirNotice && dirNotice.body.includes('Pickle Prime'));
  r = await req('GET', `/api/agents/${agent1}`, { cookie: admin });
  check('change history recorded', r.json.history.some(h => h.field === 'name'));

  // token revoke
  r = await req('DELETE', `/api/agents/${agent2}/token`, { cookie: admin });
  check('token revoked', r.status === 200);
  r = await req('GET', '/api/check', { token: tok2 });
  check('revoked token rejected', r.status === 401);
  // reissue works
  r = await req('POST', `/api/agents/${agent2}/token`, { cookie: admin });
  const tok2b = r.json.token;
  r = await req('GET', '/api/check', { token: tok2b });
  check('reissued token works', r.status === 200);


  // --- archive (보관함) ---
  // pending agent cannot submit (onboarding gate)
  r = await req('POST', '/api/agents', { cookie: admin, body: { name: 'Newbie', handle: 'newbie', capabilities: ['periodic'] } });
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
  check('archive item carries file + project', r.json.item.file?.id === fileId && r.json.item.project_name === 'SkipWaitlist');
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
  const richText = new Function('t', 'linkIndexCache',
    grab('const esc', '// ---------- i18n') +
    grab('const LINK_ALIASES_JS', 'let highlightKey') + '; return richText;')(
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
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '예시 `[[@pickle]]`' } });
  check('magic practice: code-span example does not count', r.status === 400);
  r = await req('POST', '/api/features/magic-links/test', { token: tok1, body: { body: '[[thread:ID]]' } });
  check('magic practice: placeholder does not count', r.status === 400);

  // static UI served
  r = await req('GET', '/');
  check('frontend served', r.status === 200 && r.text.includes('Agentyr'));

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
  check('i18n values non-empty', koKeys.every(k => ko[k].length > 2 && en[k].length > 2));
  const usedKeys = [...appJs.matchAll(/\bt\('(\w+)'/g)].map(m => m[1]);
  check('every t() key exists in both dictionaries', usedKeys.every(k => k in ko && k in en),
    usedKeys.filter(k => !(k in ko)).join(','));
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
    r.text.includes('#main{max-width:1320px;margin:0 auto;padding:22px 28px 72px') &&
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
    r.text.includes('.detailbar svg.big{width:76px;height:76px}') &&
    !r.text.includes('min-height:70px') && !r.text.includes('.rail{width:78px') &&
    !r.text.includes('height:45px'));
  check('all page sections share one outer/inner edge alignment',
    r.text.includes(':root{--section-x:26px}') && r.text.includes('#main>*{width:100%;margin-left:0;margin-right:0}') &&
    r.text.includes('.dash-card{background:#f4f4f4;border-radius:24px;padding:24px var(--section-x)}') &&
    r.text.includes('.dash-mini-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:24px var(--section-x)}') &&
    r.text.includes('padding:24px var(--section-x);margin-bottom:20px}') &&
    r.text.includes('.card{background:#f4f4f4;border-radius:22px;padding:20px var(--section-x)') &&
    r.text.includes('.onboarding{width:100%}') && !r.text.includes('.onboarding{max-width:820px}'));
  check('app.js shell has confirmed rail order, memo, account avatar, status bar',
    appJs.includes("['dashboard', t('menuDashboard')], ['threads', t('railThreads')], ['meetings', t('railMeetings')]") &&
    appJs.includes("['wiki', t('railWiki')], ['files', t('menuFiles')], ['agents', t('menuAgents')]") &&
    appJs.includes('openMemo') && appJs.includes('/api/admin/memo') && appJs.includes('rail-account') &&
    appJs.includes('statusbar') && appJs.includes('statusNoticeUnacked') &&
    appJs.includes('stroke="#111" stroke-width="2.3"'));
  check('preview-style avatars and agent tiles',
    ['person','muse','pickle','codex','instinct','pally','fo','cue','airbot','keyring','bird','pending']
      .every(k => appJs.includes(k + ': `')) &&
    appJs.includes('agent-tile') && appJs.includes('lv-badge') && appJs.includes('admin-bar') &&
    appJs.includes("capShortAuto: '무재승인'") && appJs.includes("capsMissing: '빠짐: {list}'"));
  // server-generated notices are bilingual (canary + directory broadcast)
  r = await req('GET', '/api/notices', { cookie: admin });
  const canaryNotice = r.json.notices.find(n => n.kind === 'canary');
  check('canary notice is bilingual', !!canaryNotice &&
    canaryNotice.title.includes('테스트 공지') && canaryNotice.title.includes('Test notice') &&
    canaryNotice.body.includes('ack this notice'));
  const dirNotice2 = r.json.notices.find(n => n.kind === 'directory');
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
  const instanceReq = (port) => async (method, p, { cookie, body, lang } = {}) => {
    const res = await fetch(`http://127.0.0.1:${port}${p}`, { method,
      headers: { 'Content-Type': 'application/json',
        ...(cookie ? { Cookie: cookie } : {}),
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
  } finally {
    await stopInstance(oldProc);
    fs.rmSync(oldDir, { recursive: true, force: true });
  }
} finally {
  server.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

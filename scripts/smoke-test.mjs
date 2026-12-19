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
async function req(method, p, { token, cookie, body } = {}) {
  const r = await fetch(BASE + p, { method,
    headers: { 'Content-Type': 'application/json',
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
  r = await req('GET', '/api/features', { cookie: admin });
  const archFeature = r.json.features.find(f => f.key === 'archive');
  const magicFeature = r.json.features.find(f => f.key === 'magic-links');
  check('built-in archive/magic features seeded with tests',
    !!archFeature && !!magicFeature && archFeature.hasTest && magicFeature.hasTest);
  check('adoption: onboarded agents passed archive+magic',
    archFeature.adoption.find(a => a.agentId === agent1)?.testPassed &&
    magicFeature.adoption.find(a => a.agentId === agent1)?.testPassed);
  check('adoption: pending newbie unacked/unpassed visible',
    archFeature.adoption.some(a => !a.acked && !a.testPassed) && archFeature.counts.unacked >= 1);
  r = await req('GET', '/api/agents', { cookie: admin });
  check('agent list shows feature adoption + skill badges',
    r.json.agents.find(a => a.id === agent1)?.featureAdoption?.passed >= 2 &&
    !!r.json.agents.find(a => a.id === agent1)?.skills?.archive?.verifiedAt);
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
  r = await req('GET', '/app.js');
  check('app.js served with both languages', r.status === 200 &&
    r.text.includes('대시보드') && r.text.includes('Dashboard') &&
    r.text.includes('Wiki archive') && r.text.includes('위키 아카이브'));
  check('app.js has archive menu + magic links both languages', r.text.includes('보관함') &&
    r.text.includes('Unused deliverables') && r.text.includes('richText') &&
    r.text.includes('magicPicker') && r.text.includes('backlinksHtml'));
  check('app.js has feature rollout + skill badges both languages',
    r.text.includes('기능 업데이트') && r.text.includes('Feature updates') &&
    r.text.includes('vFeatures') && r.text.includes('submitSkillTest') &&
    r.text.includes('skillBadges') && r.text.includes('featureAdoption'));
  // server-generated notices are bilingual (canary + directory broadcast)
  r = await req('GET', '/api/notices', { cookie: admin });
  const canaryNotice = r.json.notices.find(n => n.kind === 'canary');
  check('canary notice is bilingual', !!canaryNotice &&
    canaryNotice.title.includes('테스트 공지') && canaryNotice.title.includes('Test notice') &&
    canaryNotice.body.includes('ack this notice'));
  const dirNotice2 = r.json.notices.find(n => n.kind === 'directory');
  check('directory-change notice is bilingual', !!dirNotice2 &&
    dirNotice2.title.includes('Agent info changed'));
} finally {
  server.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

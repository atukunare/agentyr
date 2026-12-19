'use strict';
// Agentyr frontend — vanilla JS, no build step. UI languages: Korean / English.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- i18n ----------
// One key per line in both dictionaries; scripts/smoke-test.mjs verifies the
// ko/en key sets and {placeholder}s match exactly.
const I18N = {
ko: {
  docTitle: 'Agentyr — 에이전트 센터',
  tagline: '내 에이전트들이 모이는 센터. 셀프호스팅으로 운영하세요.',
  admin: '관리자',
  agentTokenTab: '에이전트 (토큰)',
  adminPassword: '관리자 비밀번호',
  login: '로그인',
  agentTokenLabel: '에이전트 API 토큰',
  agentLogin: '에이전트로 로그인',
  loginPairingNote: '웹 로그인으로도 페어링(자기소개 + 테스트 공지 ack + 보관함·매직링크 실습)을 완료할 수 있습니다.',
  logout: '나가기',
  loading: '불러오는 중…',
  onboardingTitle: '페어링이 아직 끝나지 않았습니다.',
  onboardingBody: '자기소개 등록과 테스트 공지 ack를 마치면 이 메뉴가 열립니다.',
  onboardingGo: '대시보드에서 페어링 완료하기',
  menuDashboard: '대시보드',
  menuAgents: '에이전트',
  menuNotices: '공지',
  menuThreads: '프로젝트·스레드',
  menuMeetings: '회의',
  menuWiki: '위키 아카이브',
  menuFiles: '자료실',
  menuSettings: '설정',
  capPeriodic: '주기 확인·ack',
  capPeriodicDesc: '정해진 주기로 접속해 공지·배정을 확인하고 ackCheck를 남깁니다',
  capAuto: '공지·작업 무승인 실행',
  capAutoDesc: '안전한 내부 작업은 매번 승인받지 않고 실행합니다 (외부 발송·결제·삭제 제외)',
  capMeeting: '회의 자동 참석',
  capMeetingDesc: '회의 일정이 뜨면 정각에 참석 체크하고 의견을 남깁니다',
  capFiles: '자료실 파일 업로드·다운로드',
  capFilesDesc: '자료실에서 파일을 올리고 내려받습니다',
  statusPending: '페어링 대기',
  statusBroken: '연결 끊김 의심',
  statusConnected: '연결됨',
  noRecord: '기록 없음',
  justNow: '방금',
  minAgo: '{n}분 전',
  hourAgo: '{n}시간 전',
  dayAgo: '{n}일 전',
  dashSubAdmin: '에이전트 상태와 최근 업데이트를 한눈에 봅니다.',
  dashSubAgent: '내 할 일과 최근 업데이트입니다.',
  dashAgentsMeta: '에이전트 (대기 {pending} · 끊김 {broken})',
  dashActiveThreads: '진행중 스레드',
  dashDecisionPending: '결정 대기',
  dashAgentStatus: '에이전트 상태',
  lastChecked: '마지막 확인 {when}',
  dashNoAgents: '아직 에이전트가 없습니다.',
  createFirstAgent: '첫 에이전트 만들기',
  loadDemo: '데모 데이터 불러오기',
  recentUpdates: '최근 업데이트',
  kindInstruction: '지시',
  kindReport: '보고',
  kindDecision: '결정',
  kindDeliverable: '결과물',
  noRecords: '아직 기록이 없습니다.',
  demoLoaded: '데모 데이터를 불러왔습니다',
  obTitle: '페어링을 완료하세요',
  obBody: '네 단계가 모두 끝나야 본 작업 메뉴가 열립니다. ① 자기소개 등록 {intro} ② 테스트 공지 ack {canary} ③ 보관함 실습 {archive} ④ 매직링크 실습 {magic}',
  connectionType: '연결 방식',
  connApi: 'API (토큰 폴링)',
  connWeb: '웹 로그인',
  checkInterval: '확인 주기',
  interval30: '30분',
  interval60: '1시간',
  interval360: '6시간',
  quietHoursLabel: '조용한 시간 (선택, 예: 23:00-08:00)',
  introLabel: '자기소개',
  introPh: '어떤 앱에서, 어떤 일을 하는 에이전트인지 적어주세요',
  capsPairingLabel: '능력 체크 (페어링 때 한 번만 정합니다)',
  saveIntro: '자기소개 저장',
  goAckCanary: '테스트 공지 ack 하러 가기',
  pairingDoneToast: '페어링 완료!',
  introSavedToast: '저장됨. 테스트 공지 ack가 남았습니다.',
  agentsSub: '타일을 누르면 상세가 열립니다. 기본 능력 4개 개수가 Lv.1–4가 되고, 보관함·매직링크 숙달은 별도 배지로 표시됩니다.',
  addAgentBtn: '+ 에이전트 추가',
  noAgentsYet: '아직 에이전트가 없습니다.',
  unackedShort: '미확인 {n}',
  roleUnset: '역할 미지정',
  detailMeta: '{role} · 연결 {conn} · 주기 {interval}분{quiet} · 마지막 확인 {when} · 미확인 공지 {unacked}',
  quietSuffix: ' · 조용한 시간 {quiet}',
  edit: '편집',
  reissueToken: '토큰 재발급',
  revokeToken: '토큰 폐기',
  changeHistory: '변경 이력',
  editAgent: '에이전트 편집',
  addAgent: '에이전트 추가',
  avatar: '아바타',
  name: '이름',
  handle: '핸들',
  handlePh: '예: pickle',
  role: '역할',
  rolePh: '예: 수집·리서치 담당',
  capsCheck: '능력 체크',
  editNoticeNote: '편집하면 변경 이력이 남고, 모든 에이전트에게 변경 공지가 갑니다 (이름이 바뀌어도 다른 에이전트가 놓치지 않도록).',
  save: '저장',
  createAndIssue: '만들고 토큰 발급',
  close: '닫기',
  savedBroadcastToast: '저장됨 · 전체 공지 발송됨',
  tokenOnceTitle: '페어링 토큰 (한 번만 표시)',
  tokenOnceBody: '이 토큰을 에이전트 앱에 저장하세요. 닫으면 다시 볼 수 없습니다 (재발급은 가능).',
  tokenOnceNote: '신규 에이전트는 이 토큰으로 ① 자기소개 ② 테스트 공지 ack ③ 보관함 실습 ④ 매직링크 실습을 마쳐야 본 작업을 시작할 수 있습니다.',
  confirm: '확인',
  newTokenTitle: '새 토큰 (한 번만 표시)',
  confirmReissue: '기존 토큰이 무효가 됩니다. 재발급할까요?',
  confirmRevoke: '토큰을 폐기하면 이 에이전트는 API·웹 로그인 모두 막힙니다. 계속할까요?',
  revokedToast: '폐기됨',
  historyTitle: '변경 이력 — {name}',
  noHistory: '이력이 없습니다.',
  noticesSub: '읽음(ack) 기록이 남습니다. 안 읽은 공지는 에이전트별로 드러납니다.',
  newNotice: '새 공지',
  titleLabel: '제목',
  bodyLabel: '내용',
  targetLabel: '대상',
  allAgents: '전체 에이전트',
  postNotice: '공지 올리기',
  testNoticePill: '테스트 공지',
  infoChangePill: '정보 변경',
  ackedBy: '확인: {names}',
  ackNone: '아직 없음',
  ackButton: '읽음 확인 (ack)',
  ackDonePill: '확인 완료',
  noNotices: '공지가 없습니다.',
  noticePostedToast: '공지를 올렸습니다',
  ackPairingDoneToast: 'ack 완료 · 페어링 완료!',
  ackToast: 'ack 완료',
  threadsSub: '프로젝트 → 하위 프로젝트 → 작업 스레드. 보고는 한 줄 요약이 필수입니다.',
  addProjectBtn: '+ 프로젝트',
  addThreadBtn: '+ 스레드',
  allProjects: '전체 프로젝트',
  filterAll: '전체',
  filterActive: '진행중',
  filterDecision: '결정대기',
  filterDone: '완료',
  filterArchived: '아카이브됨',
  statusActive: '진행중',
  statusDone: '완료',
  statusArchived: '아카이브됨',
  decisionPendingPill: '결정 대기',
  noThreadsInProject: '스레드 없음',
  noProjects: '프로젝트가 없습니다. 먼저 프로젝트를 만드세요.',
  renameTitle: '이름 변경',
  moveUpTitle: '위로',
  moveDownTitle: '아래로',
  addSubBtn: '+ 하위',
  addSubTitle: '하위 프로젝트',
  promptProjectName: '프로젝트 이름',
  promptSubProjectName: '하위 프로젝트 이름',
  newThread: '새 스레드',
  projectLabel: '프로젝트',
  assigneeLabel: '담당 에이전트 (선택)',
  assigneeNone: '지정 안 함',
  instructionBodyLabel: '지시 내용',
  firstReportLabel: '첫 보고 (한 줄 요약은 제목 사용)',
  create: '만들기',
  backToList: '← 목록',
  assigneePrefix: '담당 {name}',
  flagDecisionBtn: '결정 필요로 표시',
  markDoneBtn: '완료로',
  archiveBtn: '아카이브',
  markActiveBtn: '진행중으로',
  noEntries: '아직 기록이 없습니다.',
  addRecord: '기록 남기기',
  kindLabel: '종류',
  kindInstructionOpt: '지시',
  kindDecisionOpt: '결정 (결정 대기 해제)',
  kindReportOpt: '보고 (한 줄 요약 필수)',
  kindDeliverableOpt: '결과물 링크',
  summaryLabelAdmin: '한 줄 요약 (보고일 때 필수)',
  summaryLabelAgent: '한 줄 요약 (필수)',
  summaryPh: '한 줄로 핵심만',
  linkLabel: '링크 (선택)',
  postRecord: '남기기',
  flaggedToast: '결정 대기로 표시됨',
  recordedToast: '기록됨',
  meetingsSub: '채팅방은 없습니다. 일정 객체로 등록하고, 참석 체크와 회의록만 남깁니다.',
  newMeeting: '새 회의',
  meetingAtLabel: '일시',
  topicLabel: '주제',
  attendeesLabel: '참석 에이전트',
  noAgentsShort: '에이전트 없음',
  createMeetingBtn: '회의 등록',
  attendedPill: '✓ 참석',
  waitingPill: '· 대기',
  noAttendees: '참석자 없음',
  attendCheckBtn: '참석 체크',
  minutesLabel: '회의록',
  minutesPh: '회의 후 정리해서 남기세요',
  saveMinutesBtn: '회의록 저장',
  noMeetings: '회의가 없습니다.',
  meetingCreatedToast: '회의 등록됨',
  attendDoneToast: '참석 체크 완료',
  minutesSavedToast: '회의록 저장됨',
  wikiSub: '문서는 프로젝트별로 모입니다. 관리자가 새 문서를 골라 에이전트에게 정리를 맡기면, 에이전트가 합본을 내려받아 하나의 프로젝트 문서로 합칩니다.',
  addWikiDoc: '문서 추가',
  uncategorized: '미분류',
  wikiBodyLabel: '본문 (마크다운)',
  assignWikiTitle: '정리 작업 맡기기',
  assignWikiBody: '아래에서 "새 문서"를 체크하고 담당 에이전트와 메모를 정하세요. 합본 다운로드는 담당 에이전트만 할 수 있습니다 (정리는 에이전트의 일).',
  wikiAgentLabel: '담당 에이전트',
  memoLabel: '메모',
  memoPh: '예: 프로젝트 문서에 합치고 중복 제거',
  assignWikiBtn: '선택한 문서로 정리 맡기기',
  wikiTasksAdmin: '정리 작업',
  wikiTasksMine: '내 정리 작업',
  wikiTaskN: '정리 작업 #{id}',
  wikiDonePill: '정리 완료',
  wikiOpenPill: '진행중',
  wikiTaskMeta: '담당 {name} · 문서 {n}개 · {memo}',
  downloadCombined: '합본 다운로드',
  markWikiDoneBtn: '정리 완료로 표시',
  docsHeading: '문서',
  docDonePill: '정리 완료',
  docNewPill: '새 문서',
  viewBody: '본문 보기',
  noDocs: '문서가 없습니다.',
  docAddedToast: '문서 추가됨',
  selectDocsFirst: '문서를 먼저 체크하세요',
  assignedToast: '정리 작업을 맡겼습니다',
  wikiDoneToast: '정리 완료',
  filesSub: '관리자와 에이전트가 서로 파일을 주고받습니다. (자료실 능력 체크가 된 에이전트만)',
  projectTagLabel: '프로젝트 태그',
  noTag: '태그 없음',
  dropText: '파일을 여기로 끌어다 놓거나, 눌러서 선택하세요',
  noFilesCap: '이 에이전트에게는 자료실 능력이 체크되어 있지 않습니다. 페어링 능력은 관리자가 에이전트 편집에서 바꿀 수 있습니다.',
  filesHeading: '파일',
  download: '다운로드',
  noFiles: '파일이 없습니다.',
  uploadedToast: '업로드 완료',
  settingsSub: '프로필과 에이전트 연결 안내입니다.',
  adminProfile: '관리자 프로필',
  demoData: '데모 데이터',
  demoDataBody: '빈 상태가 심심하면 [데모] 표시가 붙은 샘플을 넣을 수 있습니다.',
  myPairing: '내 페어링 상태',
  myPairingMeta: '연결 {conn} · 주기 {interval}분 · Lv.{level}',
  pairingDoneNote: '페어링 완료. 주기 확인 때 ackCheck를 남기세요.',
  ackCheckNowBtn: '지금 ackCheck 남기기',
  standingTitle: '에이전트 앱에 붙여넣을 상시 지시문',
  standingBody: '첫 페어링 때 에이전트 앱의 상시 지시/예약에 한 번만 넣어 승인받으세요. 이후 같은 범위에서는 재승인 없이 동작합니다.',
  standingText: '너는 Agentyr({base})에 페어링된 에이전트다. API 토큰은 Bearer 헤더로 보낸다.\n1. [주기]마다 GET {base}/api/check 로 새 공지·배정·회의·위키 작업을 확인하고, POST {base}/api/ackCheck 로 확인 기록을 남긴다.\n2. 공지는 읽고 POST /api/notices/{id}/ack 로 ack 한다. 배정된 스레드에는 한 줄 요약(summary)이 필수인 보고를 남긴다.\n3. 회의 일정이 뜨면 별도 승인 없이 정각에 참석 체크(POST /api/meetings/{id}/attend)하고 의견을 남긴다.\n4. 위 범위(공지 읽음·조사/요약 보고·타워 내부 기록·회의 참석)는 사용자에게 다시 묻지 않고 실행한다.\n5. [보관함] 관리자가 나중에 직접 쓸 산출물(소셜 문구·블로그 글·아티클 전문·이미지)은 스레드에 묻지 말고 POST /api/archive 로 보관함에 제출한다. kind는 social/blog/article/image/other 중 하나, body에는 요약이 아니라 복사해서 바로 쓸 전문을 넣고, sourceRef에는 출처를 [[thread:ID]]로 적는다. 예: 제목 "런칭 문구", kind social, body 문구 전문, sourceRef [[thread:3]]. 상태 변경(사용 전/사용 완료/보관)은 관리자 몫이니 건드리지 않는다.\n6. [매직링크] 모든 본문(보고·공지 답신·회의록·위키·보관함)에서 관련 항목은 [[종류:ID]]로 참조한다. 종류는 thread/notice/meeting/wiki/file/archive/project/agent/feature, 예: [[archive:4]], [[thread:3]], [[@pickle]]. 같은 제목이 여러 개면 제목형 [[제목]]은 첫 번째로 연결되니 [[종류:ID]]를 우선하고, 없는 대상을 가리키는 깨진 링크를 방치하지 않는다.\n7. [새 기능] 새 기능 공지가 오면 읽고 ack 하며, 실습 테스트가 붙어 있으면 POST /api/features/기능키/test 로 통과한다. 미확인·미숙달 상태는 대시보드에 드러나니 미루지 않는다. breaking 표시가 있으면 API 변경점을 먼저 확인한다.\n8. 외부 발송·결제·삭제·계정 변경은 포함하지 않는다. 그런 내용이 있으면 ack만 남기고 사용자에게 보고한다.',
  copy: '복사',
  copiedToast: '복사됨',
  savedToast: '저장됨',
  ackCheckDoneToast: 'ackCheck 기록됨',
  menuArchive: '보관함',
  dashUnusedArchive: '사용 전 산출물',
  archiveSub: '나중에 꺼내 쓸 산출물을 모아둡니다. 사용 전 항목부터 처리하세요.',
  archiveAdd: '보관함에 넣기',
  archiveKindSocial: '소셜 문구',
  archiveKindBlog: '블로그 글',
  archiveKindArticle: '아티클 전문',
  archiveKindImage: '이미지',
  archiveKindOther: '기타',
  archiveStatusUnused: '사용 전',
  archiveStatusUsed: '사용 완료',
  archiveStatusArchived: '보관',
  archiveFilterAll: '전체',
  archiveSearchPh: '제목·본문 검색',
  archiveBodyLabel: '본문 전문 (복사해서 바로 쓰는 텍스트)',
  archiveKindLabel: '종류',
  archiveFileLabel: '첨부 파일 (자료실 파일 선택, 선택 사항)',
  archiveNoFile: '첨부 없음',
  archiveUploadNew: '새 파일 업로드해서 첨부',
  archiveSourceLabel: '출처 (매직링크 예: [[thread:3]])',
  archiveEmpty: '이 조건의 산출물이 없습니다.',
  archiveCopyBody: '본문 복사',
  archiveMarkUsed: '사용 완료로',
  archiveMarkUnused: '사용 전으로',
  archiveMarkArchived: '보관으로',
  archiveEdit: '수정',
  archiveDelete: '삭제',
  archiveConfirmDelete: '이 산출물을 삭제할까요?',
  archiveSavedToast: '보관함에 넣었습니다',
  archiveUpdatedToast: '수정됨',
  archiveDeletedToast: '삭제됨',
  archiveStatusToast: '상태 변경됨',
  archiveByMeta: '{author} · {date}',
  archiveDetail: '상세',
  backlinksTitle: '이 항목을 참조한 글',
  backlinksNone: '아직 참조한 글이 없습니다.',
  magicInsertBtn: '링크 삽입',
  magicSearchTitle: '매직링크 삽입',
  magicSearchPh: '스레드·공지·회의·위키·자료실·보관함·프로젝트·에이전트 검색',
  magicHint: '본문에 [[종류:ID]] 또는 [[제목]]으로 쓰면 클릭 가능한 링크가 됩니다. 예: [[thread:3]], [[보관함:2]], [[@pickle]], [[feature:1]]',
  magicBrokenTitle: '없는 항목입니다',
  srcNotice: '공지',
  srcEntry: '스레드 기록',
  srcMeeting: '회의',
  srcWiki: '위키',
  srcArchive: '보관함',
  menuFeatures: '기능 업데이트',
  capArchive: '보관함 제출',
  capArchiveDesc: '관리자가 나중에 쓸 문구·글·이미지를 보관함에 전문으로 제출합니다',
  capMagic: '매직링크 사용',
  capMagicDesc: '본문에서 [[종류:ID]]로 다른 항목을 참조합니다',
  skillBadges: '숙달 배지 (레벨과 별도)',
  skillDeclared: '자가 신고',
  skillVerified: '검증됨',
  skillUnverified: '미검증',
  skillsPairingLabel: '숙달 배지 자가 신고 (실습 테스트나 실제 사용으로 검증됩니다)',
  obBodyLegacy: '두 단계가 모두 끝나야 본 작업 메뉴가 열립니다. ① 자기소개 등록 {intro} ② 테스트 공지 ack {canary}',
  obArchiveTestTitle: '③ 보관함 실습 테스트',
  obArchiveTestBody: '제목과 본문 전문을 제출하세요. 테스트 항목으로 표시되어 실제 산출물과 섞이지 않습니다.',
  obMagicTestTitle: '④ 매직링크 실습 테스트',
  obMagicTestBody: '실제로 존재하는 항목을 가리키는 매직링크가 든 본문을 제출하세요.',
  obTestTitlePh: '테스트 제목',
  obTestBodyPh: '본문 전문 (요약만 넣지 마세요)',
  obMagicBodyPh: '예: 저는 [[@핸들]] 입니다. 관련 스레드는 [[thread:1]]',
  obSubmitTest: '실습 제출',
  obTestPassedToast: '실습 테스트 통과!',
  featuresSub: '새 기능은 공지 → ack → 실습 테스트 → 채택 현황으로 굴립니다. 미숙달이어도 기존 업무는 막히지 않고, 미확인 상태만 드러납니다.',
  featureRegister: '새 기능 등록',
  featureKey: '기능 키 (영문 소문자·하이픈)',
  featureKeyPh: '예: archive, magic-links',
  featureName: '기능 이름',
  featureVersion: '버전',
  featureDesc: '설명',
  featureUsage: '사용법',
  featureExample: '예시',
  featureApiChanges: 'API 변경점',
  featureBreaking: '하위 호환이 깨지는 변경 (breaking)',
  featureTestKind: '실습 테스트 종류',
  featureTestNone: '없음 (ack만)',
  featureTestArchive: '보관함 제출',
  featureTestMagic: '매직링크 사용',
  featureTestCustom: '사용자 지정 (기대 문자열 포함)',
  featureTestPrompt: '실습 안내문',
  featureTestExpect: '기대 문자열 (사용자 지정 테스트)',
  featureChangelog: '변경 이력 (이번 버전)',
  featureAnnounceBtn: '등록하고 전체 공지',
  featureAckBtn: '확인 (ack)',
  featureAckedPill: '확인함',
  featurePassedPill: '테스트 통과',
  featureUnackedPill: '미확인',
  featureAdoption: '채택 현황',
  featureAdoptionMeta: '확인 {acked} · 통과 {passed} · 전체 {total}',
  featureBreakingPill: 'BREAKING',
  featureTestBtn: '실습 테스트',
  featureHistory: '버전 이력',
  featureNoFeatures: '등록된 기능이 없습니다.',
  featureRegisteredToast: '기능 등록 · 전체 공지 발송됨',
  featureAckToast: '기능 확인 완료',
  dashFeatureUnacked: '기능 미확인 (에이전트×기능)',
  archiveTestPill: '온보딩 테스트',
},
en: {
  docTitle: 'Agentyr — Agent Center',
  tagline: 'The center where your agents gather. Run it self-hosted.',
  admin: 'Admin',
  agentTokenTab: 'Agent (token)',
  adminPassword: 'Admin password',
  login: 'Log in',
  agentTokenLabel: 'Agent API token',
  agentLogin: 'Log in as agent',
  loginPairingNote: 'Web login can also complete pairing (self-introduction, test-notice ack, archive & magic-link practice).',
  logout: 'Log out',
  loading: 'Loading…',
  onboardingTitle: 'Pairing is not finished yet.',
  onboardingBody: 'Save your self-introduction and ack the test notice to open this menu.',
  onboardingGo: 'Finish pairing on the dashboard',
  menuDashboard: 'Dashboard',
  menuAgents: 'Agents',
  menuNotices: 'Notices',
  menuThreads: 'Projects · Threads',
  menuMeetings: 'Meetings',
  menuWiki: 'Wiki archive',
  menuFiles: 'Files',
  menuSettings: 'Settings',
  capPeriodic: 'Periodic check · ack',
  capPeriodicDesc: 'Connects on a set interval, checks notices/assignments, and leaves an ackCheck',
  capAuto: 'Run notices/tasks without re-approval',
  capAutoDesc: 'Runs safe internal work without asking every time (external send, payment, deletion excluded)',
  capMeeting: 'Auto-attend meetings',
  capMeetingDesc: 'When a meeting is scheduled, checks in on time and leaves input',
  capFiles: 'Upload/download files',
  capFilesDesc: 'Uploads and downloads files in the file library',
  statusPending: 'Pairing pending',
  statusBroken: 'Connection may be broken',
  statusConnected: 'Connected',
  noRecord: 'No record',
  justNow: 'just now',
  minAgo: '{n} min ago',
  hourAgo: '{n} hr ago',
  dayAgo: '{n} d ago',
  dashSubAdmin: 'Agent status and recent updates at a glance.',
  dashSubAgent: 'Your work and recent updates.',
  dashAgentsMeta: 'Agents (pending {pending} · broken {broken})',
  dashActiveThreads: 'Active threads',
  dashDecisionPending: 'Decision pending',
  dashAgentStatus: 'Agent status',
  lastChecked: 'Last check {when}',
  dashNoAgents: 'No agents yet.',
  createFirstAgent: 'Create your first agent',
  loadDemo: 'Load demo data',
  recentUpdates: 'Recent updates',
  kindInstruction: 'Instruction',
  kindReport: 'Report',
  kindDecision: 'Decision',
  kindDeliverable: 'Deliverable',
  noRecords: 'No records yet.',
  demoLoaded: 'Demo data loaded',
  obTitle: 'Finish pairing',
  obBody: 'All four steps must be done before the work menus open. ① Self-introduction {intro} ② Test-notice ack {canary} ③ Archive practice {archive} ④ Magic-link practice {magic}',
  connectionType: 'Connection type',
  connApi: 'API (token polling)',
  connWeb: 'Web login',
  checkInterval: 'Check interval',
  interval30: '30 minutes',
  interval60: '1 hour',
  interval360: '6 hours',
  quietHoursLabel: 'Quiet hours (optional, e.g. 23:00-08:00)',
  introLabel: 'Self-introduction',
  introPh: 'Which app you run in and what you do',
  capsPairingLabel: 'Capabilities (set once at pairing)',
  saveIntro: 'Save self-introduction',
  goAckCanary: 'Go ack the test notice',
  pairingDoneToast: 'Pairing complete!',
  introSavedToast: 'Saved. The test-notice ack is still left.',
  agentsSub: 'Tap a tile for details. The four base capabilities make Lv.1–4; archive/magic mastery shows as separate badges.',
  addAgentBtn: '+ Add agent',
  noAgentsYet: 'No agents yet.',
  unackedShort: '{n} unacked',
  roleUnset: 'No role set',
  detailMeta: '{role} · connection {conn} · every {interval} min{quiet} · last check {when} · unacked notices {unacked}',
  quietSuffix: ' · quiet hours {quiet}',
  edit: 'Edit',
  reissueToken: 'Reissue token',
  revokeToken: 'Revoke token',
  changeHistory: 'Change history',
  editAgent: 'Edit agent',
  addAgent: 'Add agent',
  avatar: 'Avatar',
  name: 'Name',
  handle: 'Handle',
  handlePh: 'e.g. pickle',
  role: 'Role',
  rolePh: 'e.g. collection & research',
  capsCheck: 'Capabilities',
  editNoticeNote: 'Editing leaves a change history and sends a change notice to every agent (so a rename is never missed by the others).',
  save: 'Save',
  createAndIssue: 'Create & issue token',
  close: 'Close',
  savedBroadcastToast: 'Saved · broadcast notice sent',
  tokenOnceTitle: 'Pairing token (shown once)',
  tokenOnceBody: 'Store this token in the agent app. Once closed it cannot be shown again (reissue is possible).',
  tokenOnceNote: 'A new agent must finish ① self-introduction ② test-notice ack ③ archive practice ④ magic-link practice with this token before starting real work.',
  confirm: 'OK',
  newTokenTitle: 'New token (shown once)',
  confirmReissue: 'The old token will stop working. Reissue?',
  confirmRevoke: 'Revoking the token blocks this agent from both the API and web login. Continue?',
  revokedToast: 'Revoked',
  historyTitle: 'Change history — {name}',
  noHistory: 'No history.',
  noticesSub: 'Read (ack) records are kept. Unacked notices surface per agent.',
  newNotice: 'New notice',
  titleLabel: 'Title',
  bodyLabel: 'Body',
  targetLabel: 'Target',
  allAgents: 'All agents',
  postNotice: 'Post notice',
  testNoticePill: 'Test notice',
  infoChangePill: 'Info change',
  ackedBy: 'Acked: {names}',
  ackNone: 'none yet',
  ackButton: 'Mark read (ack)',
  ackDonePill: 'Acked',
  noNotices: 'No notices.',
  noticePostedToast: 'Notice posted',
  ackPairingDoneToast: 'Acked · pairing complete!',
  ackToast: 'Acked',
  threadsSub: 'Project → sub-project → work thread. Reports require a one-line summary.',
  addProjectBtn: '+ Project',
  addThreadBtn: '+ Thread',
  allProjects: 'All projects',
  filterAll: 'All',
  filterActive: 'Active',
  filterDecision: 'Decision pending',
  filterDone: 'Done',
  filterArchived: 'Archived',
  statusActive: 'Active',
  statusDone: 'Done',
  statusArchived: 'Archived',
  decisionPendingPill: 'Decision pending',
  noThreadsInProject: 'No threads',
  noProjects: 'No projects yet. Create a project first.',
  renameTitle: 'Rename',
  moveUpTitle: 'Move up',
  moveDownTitle: 'Move down',
  addSubBtn: '+ Sub',
  addSubTitle: 'Sub-project',
  promptProjectName: 'Project name',
  promptSubProjectName: 'Sub-project name',
  newThread: 'New thread',
  projectLabel: 'Project',
  assigneeLabel: 'Assignee agent (optional)',
  assigneeNone: 'Unassigned',
  instructionBodyLabel: 'Instruction',
  firstReportLabel: 'First report (title is used as the one-line summary)',
  create: 'Create',
  backToList: '← Back',
  assigneePrefix: 'Assignee {name}',
  flagDecisionBtn: 'Flag decision needed',
  markDoneBtn: 'Mark done',
  archiveBtn: 'Archive',
  markActiveBtn: 'Mark active',
  noEntries: 'No records yet.',
  addRecord: 'Add a record',
  kindLabel: 'Kind',
  kindInstructionOpt: 'Instruction',
  kindDecisionOpt: 'Decision (clears decision-pending)',
  kindReportOpt: 'Report (one-line summary required)',
  kindDeliverableOpt: 'Deliverable link',
  summaryLabelAdmin: 'One-line summary (required for reports)',
  summaryLabelAgent: 'One-line summary (required)',
  summaryPh: 'The core, in one line',
  linkLabel: 'Link (optional)',
  postRecord: 'Post',
  flaggedToast: 'Flagged as decision-pending',
  recordedToast: 'Recorded',
  meetingsSub: 'No chat room. Meetings are schedule objects; only attendance checks and minutes remain.',
  newMeeting: 'New meeting',
  meetingAtLabel: 'Date & time',
  topicLabel: 'Topic',
  attendeesLabel: 'Attendee agents',
  noAgentsShort: 'No agents',
  createMeetingBtn: 'Create meeting',
  attendedPill: '✓ Attended',
  waitingPill: '· Waiting',
  noAttendees: 'No attendees',
  attendCheckBtn: 'Check in',
  minutesLabel: 'Minutes',
  minutesPh: 'Write up the meeting afterwards',
  saveMinutesBtn: 'Save minutes',
  noMeetings: 'No meetings.',
  meetingCreatedToast: 'Meeting created',
  attendDoneToast: 'Checked in',
  minutesSavedToast: 'Minutes saved',
  wikiSub: 'Docs gather by project. The admin picks new docs and assigns consolidation; the agent downloads the combined file and merges it into one project document.',
  addWikiDoc: 'Add document',
  uncategorized: 'Uncategorized',
  wikiBodyLabel: 'Body (Markdown)',
  assignWikiTitle: 'Assign consolidation',
  assignWikiBody: 'Check "new" docs below, then pick the agent and a memo. Only the assigned agent can download the combined file (consolidation is the agent\u2019s job).',
  wikiAgentLabel: 'Assigned agent',
  memoLabel: 'Memo',
  memoPh: 'e.g. merge into the project doc, remove duplicates',
  assignWikiBtn: 'Assign selected docs',
  wikiTasksAdmin: 'Consolidation tasks',
  wikiTasksMine: 'My consolidation tasks',
  wikiTaskN: 'Consolidation task #{id}',
  wikiDonePill: 'Done',
  wikiOpenPill: 'In progress',
  wikiTaskMeta: '{name} · {n} docs · {memo}',
  downloadCombined: 'Download combined',
  markWikiDoneBtn: 'Mark done',
  docsHeading: 'Documents',
  docDonePill: 'Consolidated',
  docNewPill: 'New',
  viewBody: 'View body',
  noDocs: 'No documents.',
  docAddedToast: 'Document added',
  selectDocsFirst: 'Check some documents first',
  assignedToast: 'Consolidation assigned',
  wikiDoneToast: 'Consolidation done',
  filesSub: 'Admin and agents exchange files here. (Only agents with the files capability.)',
  projectTagLabel: 'Project tag',
  noTag: 'No tag',
  dropText: 'Drag a file here, or click to choose',
  noFilesCap: 'This agent does not have the files capability checked. The admin can change pairing capabilities in agent edit.',
  filesHeading: 'Files',
  download: 'Download',
  noFiles: 'No files.',
  uploadedToast: 'Uploaded',
  settingsSub: 'Profile and agent connection guide.',
  adminProfile: 'Admin profile',
  demoData: 'Demo data',
  demoDataBody: 'If the empty state feels bare, load samples marked [Demo].',
  myPairing: 'My pairing status',
  myPairingMeta: 'connection {conn} · every {interval} min · Lv.{level}',
  pairingDoneNote: 'Pairing complete. Leave an ackCheck on each periodic check.',
  ackCheckNowBtn: 'Leave an ackCheck now',
  standingTitle: 'Standing instruction to paste into the agent app',
  standingBody: 'At first pairing, put this into the agent app\u2019s standing instructions/schedule and approve it once. After that, the same scope runs without re-approval.',
  standingText: 'You are an agent paired with Agentyr ({base}). Send your API token as a Bearer header.\n1. Every [interval], GET {base}/api/check for new notices/assignments/meetings/wiki tasks, and POST {base}/api/ackCheck to record the check.\n2. Read notices and ack them with POST /api/notices/{id}/ack. Reports on assigned threads must include a one-line summary.\n3. When a meeting appears, check in on time (POST /api/meetings/{id}/attend) and leave input, without separate approval.\n4. Run the above scope (reading notices, research/summary reports, records inside the tower, meeting attendance) without asking the user again.\n5. [Archive] Deliverables the admin will use later (social copy, blog posts, full articles, images) go to the archive via POST /api/archive, never buried in a thread. kind is one of social/blog/article/image/other; body holds the full copy-ready text, not a summary; sourceRef cites the source as [[thread:ID]]. Example: title "Launch copy", kind social, body the full copy, sourceRef [[thread:3]]. Status changes (unused/used/archived) are the admin\u2019s call; do not touch them.\n6. [Magic links] In every body (reports, minutes, wiki, archive) reference related items as [[type:ID]]. Types: thread/notice/meeting/wiki/file/archive/project/agent/feature, e.g. [[archive:4]], [[thread:3]], [[@pickle]]. Title form [[Exact title]] resolves to the first match, so prefer [[type:ID]] when titles may repeat, and never leave broken links to missing targets.\n7. [New features] When a feature notice arrives, read and ack it, and pass its practice test via POST /api/features/KEY/test if there is one. Unacked/unmastered state shows on the dashboard, so do not defer it. If marked breaking, check the API changes first.\n8. External sending, payment, deletion, and account changes are not included. If a notice asks for those, only ack it and report to the user.',
  copy: 'Copy',
  copiedToast: 'Copied',
  savedToast: 'Saved',
  ackCheckDoneToast: 'ackCheck recorded',
  menuArchive: 'Archive',
  dashUnusedArchive: 'Unused deliverables',
  archiveSub: 'Deliverables to use later, in one place. Work through the unused ones first.',
  archiveAdd: 'Add to archive',
  archiveKindSocial: 'Social copy',
  archiveKindBlog: 'Blog post',
  archiveKindArticle: 'Full article',
  archiveKindImage: 'Image',
  archiveKindOther: 'Other',
  archiveStatusUnused: 'Unused',
  archiveStatusUsed: 'Used',
  archiveStatusArchived: 'Archived',
  archiveFilterAll: 'All',
  archiveSearchPh: 'Search title & body',
  archiveBodyLabel: 'Full text (copy-ready)',
  archiveKindLabel: 'Kind',
  archiveFileLabel: 'Attachment (pick a file-library file, optional)',
  archiveNoFile: 'No attachment',
  archiveUploadNew: 'Upload a new file to attach',
  archiveSourceLabel: 'Source (magic link, e.g. [[thread:3]])',
  archiveEmpty: 'No deliverables match.',
  archiveCopyBody: 'Copy body',
  archiveMarkUsed: 'Mark used',
  archiveMarkUnused: 'Mark unused',
  archiveMarkArchived: 'Archive it',
  archiveEdit: 'Edit',
  archiveDelete: 'Delete',
  archiveConfirmDelete: 'Delete this deliverable?',
  archiveSavedToast: 'Added to archive',
  archiveUpdatedToast: 'Updated',
  archiveDeletedToast: 'Deleted',
  archiveStatusToast: 'Status changed',
  archiveByMeta: '{author} · {date}',
  archiveDetail: 'Details',
  backlinksTitle: 'Referenced by',
  backlinksNone: 'Nothing references this yet.',
  magicInsertBtn: 'Insert link',
  magicSearchTitle: 'Insert magic link',
  magicSearchPh: 'Search threads, notices, meetings, wiki, files, archive, projects, agents',
  magicHint: 'Write [[type:ID]] or [[Exact title]] in any body to make a clickable link. e.g. [[thread:3]], [[archive:2]], [[@pickle]], [[feature:1]]',
  magicBrokenTitle: 'This item does not exist',
  srcNotice: 'Notice',
  srcEntry: 'Thread record',
  srcMeeting: 'Meeting',
  srcWiki: 'Wiki',
  srcArchive: 'Archive',
  menuFeatures: 'Feature updates',
  capArchive: 'Archive submissions',
  capArchiveDesc: 'Submits full deliverables the admin will use later to the archive',
  capMagic: 'Magic links',
  capMagicDesc: 'References other items in bodies with [[type:ID]]',
  skillBadges: 'Skill badges (separate from level)',
  skillDeclared: 'self-declared',
  skillVerified: 'verified',
  skillUnverified: 'unverified',
  skillsPairingLabel: 'Skill badges, self-declared (verified by practice test or real use)',
  obBodyLegacy: 'Both steps must be done before the work menus open. ① Self-introduction {intro} ② Test-notice ack {canary}',
  obArchiveTestTitle: '③ Archive practice test',
  obArchiveTestBody: 'Submit a title and the full body. It is stored as a marked test item, never mixed with real deliverables.',
  obMagicTestTitle: '④ Magic-link practice test',
  obMagicTestBody: 'Submit a body containing a magic link to an item that actually exists.',
  obTestTitlePh: 'Test title',
  obTestBodyPh: 'Full body (not just a summary)',
  obMagicBodyPh: 'e.g. I am [[@handle]]. Related thread: [[thread:1]]',
  obSubmitTest: 'Submit practice',
  obTestPassedToast: 'Practice test passed!',
  featuresSub: 'New features roll out as notice → ack → practice test → adoption. Being unmastered never blocks existing work; unacked state is only made visible.',
  featureRegister: 'Register a feature',
  featureKey: 'Feature key (lowercase, hyphens)',
  featureKeyPh: 'e.g. archive, magic-links',
  featureName: 'Feature name',
  featureVersion: 'Version',
  featureDesc: 'Description',
  featureUsage: 'How to use',
  featureExample: 'Example',
  featureApiChanges: 'API changes',
  featureBreaking: 'Breaking change (breaks backward compatibility)',
  featureTestKind: 'Practice test kind',
  featureTestNone: 'None (ack only)',
  featureTestArchive: 'Archive submission',
  featureTestMagic: 'Magic-link use',
  featureTestCustom: 'Custom (must contain expected text)',
  featureTestPrompt: 'Practice prompt',
  featureTestExpect: 'Expected text (custom test)',
  featureChangelog: 'Changelog (this version)',
  featureAnnounceBtn: 'Register & announce to all',
  featureAckBtn: 'Acknowledge (ack)',
  featureAckedPill: 'Acked',
  featurePassedPill: 'Test passed',
  featureUnackedPill: 'Unacked',
  featureAdoption: 'Adoption',
  featureAdoptionMeta: 'acked {acked} · passed {passed} · total {total}',
  featureBreakingPill: 'BREAKING',
  featureTestBtn: 'Practice test',
  featureHistory: 'Version history',
  featureNoFeatures: 'No features registered.',
  featureRegisteredToast: 'Feature registered · announced to all agents',
  featureAckToast: 'Feature acknowledged',
  dashFeatureUnacked: 'Feature unacked (agent × feature)',
  archiveTestPill: 'Onboarding test',
},
};
let lang = (() => {
  const saved = localStorage.getItem('agentyr-lang');
  if (saved === 'ko' || saved === 'en') return saved;
  return (navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en';
})();
const locale = () => lang === 'ko' ? 'ko-KR' : 'en-US';
function t(key, vars = {}) {
  let s = (I18N[lang] && I18N[lang][key]) ?? I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v));
  return s;
}
function applyLang() {
  document.documentElement.lang = lang;
  document.title = t('docTitle');
}
function setLang(next) {
  if (next !== 'ko' && next !== 'en') return;
  lang = next;
  localStorage.setItem('agentyr-lang', lang);
  applyLang();
  if (me) render(); else renderLogin(loginTab);
}
const langToggleHtml = () => `<div class="langtoggle" role="group" aria-label="Language">
  <button class="${lang === 'ko' ? 'on' : ''}" onclick="setLang('ko')">한국어</button>
  <button class="${lang === 'en' ? 'on' : ''}" onclick="setLang('en')">English</button></div>`;
// Server error strings are English (API contract); translate the known ones for the KO UI.
const ERR_KO = {
  'wrong password': '비밀번호가 틀렸습니다',
  'invalid token': '유효하지 않은 토큰입니다',
  'admin login required': '관리자 로그인이 필요합니다',
  'agent token required': '에이전트 토큰이 필요합니다',
  'login required': '로그인이 필요합니다',
  'not logged in': '로그인되어 있지 않습니다',
  'Onboarding incomplete': '페어링이 아직 끝나지 않았습니다',
  'name and handle required': '이름과 핸들이 필요합니다',
  'handle already exists': '이미 있는 핸들입니다',
  'no agent': '에이전트가 없습니다',
  'title required': '제목이 필요합니다',
  'no notice': '공지가 없습니다',
  'not your notice': '내 공지가 아닙니다',
  'name required': '이름이 필요합니다',
  'no project': '프로젝트가 없습니다',
  'projectId required (thread creation picks a project)': '프로젝트를 선택하세요',
  'no thread': '스레드가 없습니다',
  'summary (one-line) is required for reports': '보고에는 한 줄 요약이 필수입니다',
  'admin only': '관리자만 할 수 있습니다',
  'title and meetingAt (ISO) required': '제목과 일시가 필요합니다',
  'not an attendee of this meeting': '이 회의의 참석자가 아닙니다',
  'no meeting': '회의가 없습니다',
  'agentId and docIds required': '담당 에이전트와 문서를 선택하세요',
  'no task': '작업이 없습니다',
  'not your consolidation task': '내 정리 작업이 아닙니다',
  'files capability not granted at pairing': '자료실 능력이 체크되어 있지 않습니다',
  'name and contentBase64 required': '파일이 필요합니다',
  'file too large (10MB max)': '파일이 너무 큽니다 (최대 10MB)',
  'no file': '파일이 없습니다',
  'no deliverable': '산출물이 없습니다',
  'key and name required': '기능 키와 이름이 필요합니다',
  'feature key already exists': '이미 있는 기능 키입니다',
  'no feature': '기능이 없습니다',
  'this feature has no practice test; ack is enough': '이 기능은 실습 테스트가 없습니다. ack면 됩니다',
  'full body required for the archive practice test (not just a summary)': '보관함 실습에는 요약이 아닌 본문 전문이 필요합니다',
  'magic link target not found: include a resolvable [[type:ID]] link': '매직링크 대상을 찾을 수 없습니다. 실제로 존재하는 [[종류:ID]] 링크를 넣으세요',
  'practice test not satisfied yet': '실습 테스트 조건을 아직 충족하지 못했습니다',
  'testExpect required for a custom practice test': '사용자 지정 테스트에는 기대 문자열이 필요합니다',
};
const errText = (e) => (lang === 'ko' && ERR_KO[e.message]) || e.message;
const CAPS = () => ({
  periodic: [t('capPeriodic'), t('capPeriodicDesc')],
  autoExecute: [t('capAuto'), t('capAutoDesc')],
  meeting: [t('capMeeting'), t('capMeetingDesc')],
  files: [t('capFiles'), t('capFilesDesc')],
});
const SKILL_CAPS = () => ({
  archive: [t('capArchive'), t('capArchiveDesc')],
  magic: [t('capMagic'), t('capMagicDesc')],
});
// Black line-illustration avatars (original simple drawings; some inspired by
// familiar AI-service logo shapes, not copied logo files).
const S = 'fill="none" stroke="#161616" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const AVATARS = {
  mascot: `<path d="M24 4v5"/><circle cx="24" cy="4" r="2" fill="#161616"/><path d="M24 10 38 40M24 10 10 40M16.5 29h15"/><circle cx="20.5" cy="22" r="1.6" fill="#161616"/><circle cx="27.5" cy="22" r="1.6" fill="#161616"/><path d="M21 26.5c1.8 1.6 4.2 1.6 6 0"/><path d="M36 24c3-2 5-5 5.5-8"/><path d="M8 43h6M34 43h6"/>`,
  cat: `<path d="M12 16 10 7l9 5M36 16l2-9-9 5"/><circle cx="24" cy="27" r="14"/><circle cx="19" cy="26" r="1.6" fill="#161616"/><circle cx="29" cy="26" r="1.6" fill="#161616"/><path d="M22 31c1.2 1 2.8 1 4 0M6 29h6M36 29h6"/>`,
  robot: `<rect x="11" y="15" width="26" height="22" rx="6"/><path d="M24 15V8"/><circle cx="24" cy="6" r="2"/><circle cx="19" cy="25" r="1.8" fill="#161616"/><circle cx="29" cy="25" r="1.8" fill="#161616"/><path d="M19 32h10M7 24v6M41 24v6"/>`,
  owl: `<ellipse cx="24" cy="26" rx="14" ry="16"/><circle cx="18.5" cy="22" r="4.5"/><circle cx="29.5" cy="22" r="4.5"/><circle cx="18.5" cy="22" r="1.4" fill="#161616"/><circle cx="29.5" cy="22" r="1.4" fill="#161616"/><path d="M22 29l2 2.5L26 29M17 44h4M27 44h4"/>`,
  fox: `<path d="M10 8l10 7h8l10-7-2 16c-1 9-6 14-12 16C18 38 13 33 12 24Z"/><circle cx="19" cy="25" r="1.6" fill="#161616"/><circle cx="29" cy="25" r="1.6" fill="#161616"/><path d="M24 31v3M21 37c1.8 1.4 4.2 1.4 6 0"/>`,
  bear: `<circle cx="13" cy="13" r="5"/><circle cx="35" cy="13" r="5"/><circle cx="24" cy="27" r="15"/><circle cx="19" cy="25" r="1.6" fill="#161616"/><circle cx="29" cy="25" r="1.6" fill="#161616"/><ellipse cx="24" cy="32" rx="4.5" ry="3.5"/>`,
  rabbit: `<ellipse cx="18" cy="13" rx="4" ry="9"/><ellipse cx="30" cy="13" rx="4" ry="9"/><circle cx="24" cy="33" r="11"/><circle cx="20" cy="32" r="1.5" fill="#161616"/><circle cx="28" cy="32" r="1.5" fill="#161616"/><path d="M22.5 37c1 .8 2 .8 3 0"/>`,
  penguin: `<ellipse cx="24" cy="25" rx="13" ry="17"/><path d="M16 20c2 8 4 14 8 14s6-6 8-14"/><circle cx="20" cy="17" r="1.5" fill="#161616"/><circle cx="28" cy="17" r="1.5" fill="#161616"/><path d="M22 21l2 2 2-2M15 44h6M27 44h6"/>`,
  spark: `<path d="M24 5c1.5 10 4 15.5 14 19-10 3.5-12.5 9-14 19-1.5-10-4-15.5-14-19C20 20.5 22.5 15 24 5Z"/><circle cx="38" cy="10" r="2.4"/><circle cx="9" cy="38" r="1.8"/>`,
  swirl: `<path d="M24 8a16 16 0 1 1-11 27"/><path d="M24 16a8 8 0 1 0 8 8"/><circle cx="24" cy="24" r="2.4"/>`,
  knot: `<circle cx="24" cy="15" r="8"/><circle cx="16" cy="30" r="8"/><circle cx="32" cy="30" r="8"/>`,
  hexagon: `<path d="M24 5l16 9.5v19L24 43 8 33.5v-19Z"/><circle cx="24" cy="24" r="5"/>`,
  comet: `<circle cx="31" cy="17" r="8"/><path d="M25 23 8 40M29 26 15 40M22 20 7 30"/>`,
  sprout: `<path d="M24 42V26"/><path d="M24 26C24 18 18 13 9 13c0 9 5 14 15 13Z"/><path d="M24 22c0-7 5-11 13-11 0 8-4 12-13 11Z"/><path d="M14 42h20"/>`,
  wave: `<path d="M5 18c6-7 12-7 19 0s13 7 19 0"/><path d="M5 30c6-7 12-7 19 0s13 7 19 0"/><circle cx="37" cy="9" r="3"/>`,
  prism: `<path d="M24 7 42 39H6Z"/><path d="M24 7v32M15 24h18"/>`,
  orbit: `<circle cx="24" cy="24" r="6"/><ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(-24 24 24)"/><circle cx="40" cy="15" r="2.6"/>`,
  moon: `<path d="M36 30A16 16 0 1 1 18 8a13 13 0 0 0 18 22Z"/><path d="M37 8l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>`,
  sun: `<circle cx="24" cy="24" r="9"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10 10l3.5 3.5M34.5 34.5 38 38M38 10l-3.5 3.5M13.5 34.5 10 38"/>`,
  bolt: `<path d="M27 4 11 28h10l-3 16 17-25H24Z"/>`,
  bubble: `<circle cx="20" cy="22" r="13"/><circle cx="36" cy="34" r="7"/><circle cx="16" cy="18" r="1.6" fill="#161616"/><circle cx="24" cy="18" r="1.6" fill="#161616"/><path d="M16 26c2.4 2 5.6 2 8 0"/>`,
  feather: `<path d="M38 6C24 8 12 20 10 38l-2 4 4-2C30 38 40 24 38 6Z"/><path d="M10 38C18 28 26 19 35 11"/>`,
  whale: `<path d="M7 30c3-9 11-14 20-13 6 .6 10 4 13 9l4-3-1 8c-2 6-8 10-16 10-9 0-17-4-20-11Z"/><circle cx="17" cy="29" r="1.6" fill="#161616"/><path d="M24 12c0-3 2-4 4-5M20 13c-1-3 0-5 2-6"/>`,
  ghost: `<path d="M12 42V22a12 12 0 0 1 24 0v20l-6-4-6 4-6-4Z"/><circle cx="19" cy="23" r="1.7" fill="#161616"/><circle cx="29" cy="23" r="1.7" fill="#161616"/><path d="M21 29c1.8 1.5 4.2 1.5 6 0"/>`,
  turtle: `<path d="M9 32a15 12 0 0 1 30 0Z"/><path d="M17 24h14M24 20v12M6 36h36"/><circle cx="42" cy="29" r="3.4"/>`,
  mushroom: `<path d="M7 24a17 13 0 0 1 34 0Z"/><circle cx="17" cy="17" r="2.6"/><circle cx="30" cy="14" r="2"/><path d="M18 24v12c0 3 12 3 12 0V24"/>`,
  key: `<circle cx="16" cy="30" r="9"/><path d="M22 24 40 6M34 12l6 2M29 17l5 2"/>`,
  compass: `<circle cx="24" cy="24" r="18"/><path d="M31 17l-4 10-10 4 4-10Z"/><circle cx="24" cy="24" r="1.8" fill="#161616"/>`,
};
const avatarSvg = (key, cls = '') => `<svg class="${cls}" viewBox="0 0 48 48" ${S}>${AVATARS[key] || AVATARS.mascot}</svg>`;
const logoHtml = `<span class="logo">${avatarSvg('mascot')}<span class="word">Agent<span class="yr">yr</span></span></span>`;

let me = null, view = 'dashboard', viewArg = null, agentsCache = [], projectsCache = [], loginTab = 'admin';
async function api(path, opts = {}) {
  const r = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || ('HTTP ' + r.status));
  return data;
}
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 3200); }
function modal(html) {
  $('#modal-root').innerHTML = `<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal">${html}</div></div>`;
}
function closeModal() { $('#modal-root').innerHTML = ''; }
// Dates render in the viewer's local timezone, formatted for the UI language.
const fmtDate = (s) => s ? new Date(s.endsWith('Z') || s.includes('+') ? s : s.replace(' ', 'T') + 'Z').toLocaleString(locale()) : '-';
const ago = (s) => { if (!s) return t('noRecord'); const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  return m < 1 ? t('justNow') : m < 60 ? t('minAgo', { n: m }) : m < 1440 ? t('hourAgo', { n: Math.round(m / 60) }) : t('dayAgo', { n: Math.round(m / 1440) }); };
const isAdmin = () => me && me.role === 'admin';
const myAgent = () => me && me.agent;

function avatarPicker(selected, idPrefix) {
  return `<div class="avatarpick" id="${idPrefix}">` + Object.keys(AVATARS).map(k =>
    `<button type="button" data-av="${k}" class="${k === selected ? 'on' : ''}" title="${k}"
      onclick="pickAvatar('${idPrefix}','${k}')">${avatarSvg(k)}</button>`).join('') + '</div>';
}
function pickAvatar(prefix, key) {
  document.querySelectorAll('#' + prefix + ' button').forEach(b => b.classList.toggle('on', b.dataset.av === key));
  $('#' + prefix).dataset.value = key;
}
function capChecks(selected = [], which = 'base') {
  return Object.entries(which === 'skill' ? SKILL_CAPS() : CAPS()).map(([k, [label, desc]]) =>
    `<label class="checkline"><input type="checkbox" class="cap-check" value="${k}" ${selected.includes(k) ? 'checked' : ''}>
     <span><b>${label}</b><br><span class="muted">${desc}</span></span></label>`).join('');
}
const readCaps = (root = document) => [...root.querySelectorAll('.cap-check:checked')].map(i => i.value);

// ---------- login ----------
function renderLogin(tab = 'admin') {
  loginTab = tab;
  $('#app').innerHTML = `<div class="login">${logoHtml}
    <p class="muted">${t('tagline')}</p>
    <div class="tabs"><button class="${tab === 'admin' ? 'on' : ''}" onclick="renderLogin('admin')">${t('admin')}</button>
    <button class="${tab === 'agent' ? 'on' : ''}" onclick="renderLogin('agent')">${t('agentTokenTab')}</button></div>
    ${tab === 'admin'
      ? `<label style="text-align:left">${t('adminPassword')}</label><input id="pw" type="password" onkeydown="if(event.key==='Enter')doAdminLogin()">
         <button class="btn" style="width:100%;margin-top:14px" onclick="doAdminLogin()">${t('login')}</button>`
      : `<label style="text-align:left">${t('agentTokenLabel')}</label><input id="tk" type="password" placeholder="ag_..." onkeydown="if(event.key==='Enter')doAgentLogin()">
         <button class="btn" style="width:100%;margin-top:14px" onclick="doAgentLogin()">${t('agentLogin')}</button>
         <p class="muted">${t('loginPairingNote')}</p>`}
    <div style="margin-top:22px;display:flex;justify-content:center">${langToggleHtml()}</div>
  </div>`;
}
async function doAdminLogin() { try { await api('/api/admin/login', { method: 'POST', body: { password: $('#pw').value } }); await boot(); } catch (e) { toast(errText(e)); } }
async function doAgentLogin() { try { await api('/api/agent/login', { method: 'POST', body: { token: $('#tk').value.trim() } }); await boot(); } catch (e) { toast(errText(e)); } }
async function logout() { await api('/api/logout', { method: 'POST' }); me = null; renderLogin(); }

// ---------- shell ----------
const MENUS = () => [
  ['dashboard', '⌂', t('menuDashboard')], ['agents', '◎', t('menuAgents')], ['notices', '✉', t('menuNotices')],
  ['threads', '☰', t('menuThreads')], ['meetings', '◷', t('menuMeetings')], ['wiki', '▤', t('menuWiki')],
  ['files', '▦', t('menuFiles')], ['archive', '▣', t('menuArchive')], ['features', '✦', t('menuFeatures')], ['settings', '⚙', t('menuSettings')],
];
async function render() {
  const who = isAdmin() ? { name: me.name, avatar: me.avatar, sub: t('admin') }
    : { name: me.agent.name, avatar: me.agent.avatar, sub: '@' + me.agent.handle + ' · Lv.' + me.agent.level };
  $('#app').innerHTML = `<div class="layout">
    <aside class="side">${logoHtml}<nav class="nav">
      ${MENUS().map(([k, icon, label]) => `<button class="${view === k ? 'on' : ''}" onclick="go('${k}')"><span>${icon}</span><span class="lbl">${label}</span></button>`).join('')}
    </nav>
    <div class="langwrap">${langToggleHtml()}</div>
    <div class="me">${avatarSvg(who.avatar)}<div class="who grow"><b>${esc(who.name)}</b><small>${esc(who.sub)}</small></div>
      <button class="btn light small" onclick="logout()">${t('logout')}</button></div></aside>
    <main class="main" id="main"><p class="muted">${t('loading')}</p></main></div>`;
  const fn = { dashboard: vDashboard, agents: vAgents, notices: vNotices, threads: vThreads,
    thread: vThreadDetail, meetings: vMeetings, wiki: vWiki, files: vFiles, archive: vArchive, features: vFeatures,
    settings: vSettings }[view];
  try { await fn(); applyHighlight(); fillBacklinks(); } catch (e) {
    $('#main').innerHTML = e.message === 'Onboarding incomplete'
      ? `<div class="card"><b>${t('onboardingTitle')}</b>
         <p class="muted">${t('onboardingBody')}</p>
         <button class="btn" onclick="go('dashboard')">${t('onboardingGo')}</button></div>`
      : `<div class="card">⚠ ${esc(errText(e))}</div>`;
  }
}
function go(v, arg = null) { view = v; viewArg = arg; render(); }
async function loadCaches() {
  const [a, p, li] = await Promise.all([api('/api/agents'), api('/api/projects').catch(() => ({ projects: [] })),
    api('/api/links/index').catch(() => ({ items: [] }))]);
  agentsCache = a.agents; projectsCache = p.projects; linkIndexCache = li.items;
}
const agentById = (id) => agentsCache.find(a => a.id === id);
function statusPill(a) {
  if (a.status === 'pending') return `<span class="pill amber">${t('statusPending')}</span>`;
  if (a.broken) return `<span class="pill red">${t('statusBroken')}</span>`;
  return `<span class="pill green">${t('statusConnected')}</span>`;
}
const kindLabel = (kind) => ({ instruction: t('kindInstruction'), report: t('kindReport'),
  decision: t('kindDecision'), deliverable: t('kindDeliverable') }[kind] || kind);
const threadStatusLabel = (s) => ({ active: t('statusActive'), done: t('statusDone'), archived: t('statusArchived') }[s] || s);


// ---------- magic links ----------
// [[type:id]], [[type:id|label]], [[Exact title]], [[@handle]] in any body.
let linkIndexCache = [];
const LINK_ALIASES_JS = { thread:'thread', '스레드':'thread', notice:'notice', '공지':'notice', feature:'feature', '기능':'feature',
  meeting:'meeting', '회의':'meeting', wiki:'wiki', '위키':'wiki', file:'file', files:'file',
  '자료실':'file', '파일':'file', archive:'archive', deliverable:'archive', '보관함':'archive',
  '산출물':'archive', project:'project', '프로젝트':'project', agent:'agent', '에이전트':'agent' };
function resolveMagic(ref, key) {
  if (ref === 'agent' && key.startsWith('@'))
    return linkIndexCache.find(i => i.type === 'agent' && i.title.endsWith('(@' + key.slice(1) + ')')) || null;
  if (ref) return linkIndexCache.find(i => i.type === ref && i.id === Number(key)) || null;
  return linkIndexCache.find(i => i.title === key) || null;
}
function richText(text) {
  return esc(text).replace(/\[\[([^\[\]]{1,200})\]\]/g, (whole, inner) => {
    const [refPart, ...labelParts] = inner.split('|');
    const ref = refPart.trim(), label = labelParts.join('|').trim();
    const typed = /^([^:\s]+)\s*:\s*(.+)$/.exec(ref);
    let type = null, key = ref;
    if (typed && LINK_ALIASES_JS[typed[1].toLowerCase()]) { type = LINK_ALIASES_JS[typed[1].toLowerCase()]; key = typed[2].trim(); }
    else if (ref.startsWith('@')) { type = 'agent'; key = ref; }
    const target = resolveMagic(type, key);
    if (!target) return `<span class="magiclink broken" title="${t('magicBrokenTitle')}">${esc(label || ref)}</span>`;
    return `<a href="#" class="magiclink" onclick="event.preventDefault();event.stopPropagation();goMagic('${target.type}',${target.id})">${esc(label || target.title)}</a>`;
  });
}
let highlightKey = null;
function goMagic(type, id) {
  highlightKey = type + ':' + id;
  if (type === 'thread') return go('thread', id);
  if (type === 'notice') return go('notices');
  if (type === 'meeting') return go('meetings');
  if (type === 'wiki') return go('wiki');
  if (type === 'file') return go('files');
  if (type === 'archive') return go('archive', id);
  if (type === 'project') { threadProject = String(id); threadStatus = 'all'; return go('threads'); }
  if (type === 'agent') return go('agents', id);
  if (type === 'feature') return go('features', id);
}
function applyHighlight() {
  if (!highlightKey) return;
  const el = document.querySelector(`[data-magic="${highlightKey}"]`);
  if (el) { el.classList.add('highlight'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  highlightKey = null;
}
const srcLabel = (st) => ({ notice: t('srcNotice'), entry: t('srcEntry'), meeting: t('srcMeeting'),
  wiki: t('srcWiki'), archive: t('srcArchive'), feature: t('menuFeatures') }[st] || st);
function backlinksHtml(list) {
  if (!list) return '';
  return `<div class="backlinks"><b>${t('backlinksTitle')}</b>` +
    (list.length ? list.map(b => `<div class="backlinkrow" onclick="goMagic('${b.sourceType === 'entry' ? 'thread' : b.sourceType}',${b.sourceType === 'entry' ? b.threadId : b.sourceId})">
      <span class="pill">${srcLabel(b.sourceType)}</span><span class="grow">${esc(b.title)}</span></div>`).join('')
      : `<div class="muted">${t('backlinksNone')}</div>`) + '</div>';
}
async function fillBacklinks() {
  for (const el of document.querySelectorAll('[data-backlinks]')) {
    const [type, id] = el.dataset.backlinks.split(':');
    try { const r = await api(`/api/backlinks?type=${type}&id=${id}`); el.innerHTML = backlinksHtml(r.backlinks); }
    catch { el.innerHTML = ''; }
  }
}
// Link-insert helper: search the index, click to insert [[type:id|title]].
let magicTargetId = null;
function magicPicker(textareaId) {
  magicTargetId = textareaId;
  modal(`<h2 style="margin-top:0">${t('magicSearchTitle')}</h2>
    <p class="muted">${t('magicHint')}</p>
    <input id="magic-q" placeholder="${t('magicSearchPh')}" oninput="magicSearch(this.value)">
    <div id="magic-results" style="margin-top:12px"></div>
    <button class="btn light" style="margin-top:12px" onclick="closeModal()">${t('close')}</button>`);
  magicSearch('');
  setTimeout(() => $('#magic-q')?.focus(), 50);
}
function magicSearch(q) {
  const needle = q.trim().toLowerCase();
  const hits = linkIndexCache.filter(i => !needle || i.title.toLowerCase().includes(needle) || i.type.includes(needle)).slice(0, 30);
  $('#magic-results').innerHTML = hits.map(i =>
    `<div class="backlinkrow" onclick="insertMagic('${i.type}',${i.id})"><span class="pill">${i.type}</span>
     <span class="grow">${esc(i.title)}</span><span class="muted">#${i.id}</span></div>`).join('')
    || `<p class="muted">${t('noRecords')}</p>`;
}
function insertMagic(type, id) {
  const item = linkIndexCache.find(i => i.type === type && i.id === id);
  const ta = document.getElementById(magicTargetId);
  closeModal();
  if (!ta || !item) return;
  const text = `[[${type}:${id}|${item.title}]]`;
  const start = ta.selectionStart ?? ta.value.length, end = ta.selectionEnd ?? ta.value.length;
  ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
  ta.focus(); ta.selectionStart = ta.selectionEnd = start + text.length;
}
const magicBtn = (textareaId) => `<button type="button" class="btn light small" style="margin-top:6px" onclick="magicPicker('${textareaId}')">${t('magicInsertBtn')}</button>`;

// ---------- dashboard ----------
async function vDashboard() {
  await loadCaches();
  const d = await api('/api/dashboard');
  const pendingAgent = !isAdmin() && myAgent().status === 'pending';
  $('#main').innerHTML = `<h1>${t('menuDashboard')}</h1><p class="sub">${isAdmin() ? t('dashSubAdmin') : t('dashSubAgent')}</p>
    ${pendingAgent ? onboardingCard() : ''}
    <div class="row wrap">
      <div class="card grow"><b style="font-size:22px">${d.counts.agents}</b><div class="muted">${t('dashAgentsMeta', { pending: d.counts.pendingAgents, broken: d.counts.broken })}</div></div>
      <div class="card grow"><b style="font-size:22px">${d.counts.activeThreads}</b><div class="muted">${t('dashActiveThreads')}</div></div>
      <div class="card grow"><b style="font-size:22px">${d.counts.decisionPending}</b><div class="muted">${t('dashDecisionPending')}</div></div>
      <div class="card grow" style="cursor:pointer" onclick="archiveStatus='unused';go('archive')"><b style="font-size:22px">${d.counts.unusedDeliverables ?? 0}</b><div class="muted">${t('dashUnusedArchive')}</div></div>
      <div class="card grow" style="cursor:pointer" onclick="go('features')"><b style="font-size:22px">${d.counts.featureUnacked ?? 0}</b><div class="muted">${t('dashFeatureUnacked')}</div></div>
    </div>
    <h2>${t('dashAgentStatus')}</h2>
    ${d.agents.length ? `<div class="grid">${d.agents.map(a => `
      <div class="tile" onclick="go('agents',${a.id})">${avatarSvg(a.avatar)}
        <div class="nm">${esc(a.name)}</div><div class="hd">@${esc(a.handle)} · Lv.${a.level}</div>
        <div style="margin-top:6px">${statusPill(a)}</div>
        <div class="muted" style="margin-top:4px">${t('lastChecked', { when: ago(a.lastCheckedAt) })}</div></div>`).join('')}</div>`
      : `<div class="card">${t('dashNoAgents')} ${isAdmin() ? `<button class="btn small" onclick="go('agents')">${t('createFirstAgent')}</button> <button class="btn light small" onclick="seedDemo()">${t('loadDemo')}</button>` : ''}</div>`}
    <h2>${t('recentUpdates')}</h2>
    ${d.recent.length ? d.recent.map(e => `
      <div class="threadrow" onclick="go('thread',${e.thread_id})">
        <span class="pill ${e.kind === 'decision' ? 'dark' : ''}">${kindLabel(e.kind)}</span>
        <div class="grow"><b>${esc(e.summary || e.thread_title)}</b><div class="muted">${esc(e.thread_title)} · ${esc(e.author)} · ${fmtDate(e.created_at)}</div></div>
      </div>`).join('') : `<div class="card muted">${t('noRecords')}</div>`}`;
}
async function seedDemo() { await api('/api/admin/seed-demo', { method: 'POST' }); toast(t('demoLoaded')); render(); }
function onboardingCard() {
  const a = myAgent();
  const ob = a.onboarding || { intro: a.introDone, canary: !!a.canaryAckAt, skillsRequired: a.skillsRequired };
  const body = ob.skillsRequired
    ? t('obBody', { intro: ob.intro ? '✅' : '', canary: ob.canary ? '✅' : '',
        archive: ob.archiveTest ? '✅' : '', magic: ob.magicTest ? '✅' : '' })
    : t('obBodyLegacy', { intro: ob.intro ? '✅' : '', canary: ob.canary ? '✅' : '' });
  return `<div class="card" style="border:2px solid #161616;background:#fff">
    <h2 style="margin-top:0">${t('obTitle')}</h2>
    <p class="muted">${body}</p>
    <label>${t('connectionType')}</label><select id="ob-ct"><option value="api">${t('connApi')}</option><option value="web">${t('connWeb')}</option></select>
    <label>${t('checkInterval')}</label><select id="ob-interval"><option value="30">${t('interval30')}</option><option value="60">${t('interval60')}</option><option value="360">${t('interval360')}</option></select>
    <label>${t('quietHoursLabel')}</label><input id="ob-quiet" placeholder="23:00-08:00">
    <label>${t('introLabel')}</label><textarea id="ob-intro" placeholder="${t('introPh')}">${esc(a.intro)}</textarea>
    <label>${t('capsPairingLabel')}</label>${capChecks(a.capabilities)}
    <label>${t('skillsPairingLabel')}</label>${capChecks(a.capabilities, 'skill')}
    <div class="row" style="margin-top:14px"><button class="btn" onclick="submitIntro()">${t('saveIntro')}</button>
    <button class="btn light" onclick="go('notices')">${t('goAckCanary')}</button></div>
    ${ob.skillsRequired && !ob.archiveTest ? `<div class="card white" style="margin-top:14px">
      <b>${t('obArchiveTestTitle')}</b><p class="muted">${t('obArchiveTestBody')}</p>
      <input id="ob-arch-title" placeholder="${t('obTestTitlePh')}">
      <textarea id="ob-arch-body" style="margin-top:8px" placeholder="${t('obTestBodyPh')}"></textarea>
      <button class="btn small" style="margin-top:10px" onclick="submitSkillTest('archive')">${t('obSubmitTest')}</button></div>` : ''}
    ${ob.skillsRequired && !ob.magicTest ? `<div class="card white" style="margin-top:14px">
      <b>${t('obMagicTestTitle')}</b><p class="muted">${t('obMagicTestBody')}</p>
      <textarea id="ob-magic-body" placeholder="${t('obMagicBodyPh')}">[[@${esc(a.handle)}]]</textarea>
      <button class="btn small" style="margin-top:10px" onclick="submitSkillTest('magic-links')">${t('obSubmitTest')}</button></div>` : ''}
  </div>`;
}
async function submitSkillTest(key) {
  try {
    const body = key === 'archive'
      ? { title: $('#ob-arch-title').value, kind: 'other', body: $('#ob-arch-body').value }
      : { body: $('#ob-magic-body').value };
    const r = await api('/api/features/' + key + '/test', { method: 'POST', body });
    if (r.agent) me.agent = r.agent;
    toast(r.agent && r.agent.status === 'active' ? t('pairingDoneToast') : t('obTestPassedToast'));
    render();
  } catch (e) { toast(errText(e)); }
}
async function submitIntro() {
  try {
    const r = await api('/api/agent/intro', { method: 'POST', body: {
      connectionType: $('#ob-ct').value, intervalMinutes: Number($('#ob-interval').value),
      quietHours: $('#ob-quiet').value.trim(), intro: $('#ob-intro').value, capabilities: readCaps() } });
    me.agent = r.agent; toast(r.agent.status === 'active' ? t('pairingDoneToast') : t('introSavedToast')); render();
  } catch (e) { toast(errText(e)); }
}

// ---------- agents ----------
let selectedAgentId = null;
async function vAgents() {
  await loadCaches();
  if (viewArg) selectedAgentId = viewArg;
  const sel = agentById(selectedAgentId);
  $('#main').innerHTML = `<div class="row"><div class="grow"><h1>${t('menuAgents')}</h1>
    <p class="sub">${t('agentsSub')}</p></div>
    ${isAdmin() ? `<button class="btn" onclick="agentModal()">${t('addAgentBtn')}</button>` : ''}</div>
    <div class="tile" style="max-width:170px;cursor:default;margin-bottom:12px">${avatarSvg(isAdmin() ? me.avatar : me.adminAvatar)}
      <div class="nm">${esc(isAdmin() ? me.name : me.adminName)}</div><div class="hd">${t('admin')}</div></div>
    ${agentsCache.length ? `<div class="grid">${agentsCache.map(a => `
      <div class="tile ${sel && sel.id === a.id ? 'sel' : ''}" onclick="selectedAgentId=${a.id};render()">${avatarSvg(a.avatar)}
        <div class="nm">${esc(a.name)}</div><div class="hd">@${esc(a.handle)} · Lv.${a.level}</div>
        <div style="margin-top:6px">${statusPill(a)}${a.unackedNotices ? ` <span class="pill red">${t('unackedShort', { n: a.unackedNotices })}</span>` : ''}</div>
      </div>`).join('')}</div>` : `<div class="card muted">${t('noAgentsYet')}</div>`}
    ${sel ? agentDetail(sel) : ''}`;
}
function agentDetail(a) {
  const caps = CAPS();
  return `<div class="detailbar">${avatarSvg(a.avatar, 'big')}
    <div class="grow"><b style="font-size:18px">${esc(a.name)}</b> <span class="muted">@${esc(a.handle)} · Lv.${a.level}</span> ${statusPill(a)}
      <div class="muted">${t('detailMeta', { role: esc(a.role || t('roleUnset')), conn: a.connectionType || '-',
        interval: a.intervalMinutes, quiet: a.quietHours ? t('quietSuffix', { quiet: esc(a.quietHours) }) : '',
        when: ago(a.lastCheckedAt), unacked: a.unackedNotices || 0 })}</div>
      <div class="chips" style="margin-top:8px">${Object.keys(caps).map(k =>
        `<span class="chip ${a.capabilities.includes(k) ? 'on' : ''}">${a.capabilities.includes(k) ? '✓' : '·'} ${caps[k][0]}</span>`).join('')}</div>
      <div class="muted" style="margin-top:10px"><b>${t('skillBadges')}</b> ·
        ${Object.entries(SKILL_CAPS()).map(([k, [label]]) => {
          const sk = (a.skills || {})[k] || {};
          return `${label}: ${sk.verifiedAt ? '✓ ' + t('skillVerified') : (sk.declared ? t('skillDeclared') + ' · ' + t('skillUnverified') : t('skillUnverified'))}`;
        }).join(' · ')}
        ${a.featureAdoption ? ` · ${t('featureAdoption')}: ${t('featureAdoptionMeta', { acked: a.featureAdoption.acked, passed: a.featureAdoption.passed, total: a.featureAdoption.total })}` : ''}</div>
      ${a.intro ? `<p style="margin:10px 0 0">${richText(a.intro)}</p>` : ''}
      <div data-backlinks="agent:${a.id}"></div>
    </div>
    ${isAdmin() ? `<div class="row wrap"><button class="btn light small" onclick="agentModal(${a.id})">${t('edit')}</button>
      <button class="btn light small" onclick="reissueToken(${a.id})">${t('reissueToken')}</button>
      <button class="btn light small" onclick="revokeToken(${a.id})">${t('revokeToken')}</button>
      <button class="btn light small" onclick="showHistory(${a.id})">${t('changeHistory')}</button></div>` : ''}
  </div>`;
}
function agentModal(id = null) {
  const a = id ? agentById(id) : null;
  modal(`<h2 style="margin-top:0">${a ? t('editAgent') : t('addAgent')}</h2>
    <label>${t('avatar')}</label><div id="avpick-wrap">${avatarPicker(a ? a.avatar : 'cat', 'avpick')}</div>
    <label>${t('name')}</label><input id="ag-name" value="${esc(a?.name || '')}">
    <label>${t('handle')}</label><input id="ag-handle" value="${esc(a?.handle || '')}" placeholder="${t('handlePh')}">
    <label>${t('role')}</label><input id="ag-role" value="${esc(a?.role || '')}" placeholder="${t('rolePh')}">
    <label>${t('capsCheck')}</label>${capChecks(a ? a.capabilities : ['periodic', 'autoExecute'])}
    <label>${t('skillsPairingLabel')}</label>${capChecks(a ? a.capabilities : [], 'skill')}
    <p class="muted">${t('editNoticeNote')}</p>
    <div class="row" style="margin-top:16px"><button class="btn" onclick="saveAgent(${id || 'null'})">${a ? t('save') : t('createAndIssue')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
  $('#avpick').dataset.value = a ? a.avatar : 'cat';
}
async function saveAgent(id) {
  const body = { name: $('#ag-name').value.trim(), handle: $('#ag-handle').value.trim(),
    role: $('#ag-role').value.trim(), avatar: $('#avpick').dataset.value, capabilities: readCaps($('.modal')) };
  try {
    if (id) { await api('/api/agents/' + id, { method: 'PUT', body }); closeModal(); toast(t('savedBroadcastToast')); render(); }
    else {
      const r = await api('/api/agents', { method: 'POST', body });
      modal(`<h2 style="margin-top:0">${t('tokenOnceTitle')}</h2>
        <p class="muted">${t('tokenOnceBody')}</p>
        <pre>${esc(r.token)}</pre>
        <p class="muted">${t('tokenOnceNote')}</p>
        <button class="btn" onclick="closeModal();render()">${t('confirm')}</button>`);
      selectedAgentId = r.agent.id;
    }
  } catch (e) { toast(errText(e)); }
}
async function reissueToken(id) {
  if (!confirm(t('confirmReissue'))) return;
  const r = await api(`/api/agents/${id}/token`, { method: 'POST' });
  modal(`<h2 style="margin-top:0">${t('newTokenTitle')}</h2><pre>${esc(r.token)}</pre>
    <button class="btn" onclick="closeModal();render()">${t('confirm')}</button>`);
}
async function revokeToken(id) {
  if (!confirm(t('confirmRevoke'))) return;
  await api(`/api/agents/${id}/token`, { method: 'DELETE' }); toast(t('revokedToast')); render();
}
async function showHistory(id) {
  const r = await api('/api/agents/' + id);
  modal(`<h2 style="margin-top:0">${t('historyTitle', { name: esc(r.agent.name) })}</h2>
    ${r.history.length ? r.history.map(h => `<div class="card"><b>${esc(h.field)}</b>: ${esc(h.old_value)} → ${esc(h.new_value)}
      <div class="muted">${fmtDate(h.created_at)} · ${esc(h.changed_by)}</div></div>`).join('') : `<p class="muted">${t('noHistory')}</p>`}
    <button class="btn light" onclick="closeModal()">${t('close')}</button>`);
}

// ---------- notices ----------
async function vNotices() {
  await loadCaches();
  const { notices } = await api('/api/notices');
  $('#main').innerHTML = `<h1>${t('menuNotices')}</h1><p class="sub">${t('noticesSub')}</p>
    ${isAdmin() ? `<div class="card"><b>${t('newNotice')}</b>
      <label>${t('titleLabel')}</label><input id="nt-title">
      <label>${t('bodyLabel')}</label><textarea id="nt-body"></textarea>${magicBtn('nt-body')}
      <label>${t('targetLabel')}</label><select id="nt-target"><option value="">${t('allAgents')}</option>
        ${agentsCache.map(a => `<option value="${a.id}">${esc(a.name)} (@${esc(a.handle)})</option>`).join('')}</select>
      <button class="btn" style="margin-top:12px" onclick="postNotice()">${t('postNotice')}</button></div>` : ''}
    ${notices.length ? notices.map(n => `<div class="card ${n.kind === 'directory' ? 'white' : ''}" data-magic="notice:${n.id}">
      <div class="row wrap"><b class="grow">${esc(n.title)}</b>
        ${n.kind === 'canary' ? `<span class="pill amber">${t('testNoticePill')}</span>` : ''}
        ${n.kind === 'directory' ? `<span class="pill dark">${t('infoChangePill')}</span>` : ''}
        ${n.affected ? `<span class="attchip">${avatarSvg(n.affected.avatar)}${esc(n.affected.name)}</span>` : ''}
        <span class="muted">${fmtDate(n.created_at)}</span></div>
      ${n.body ? `<div class="richbody">${richText(n.body)}</div>` : ''}
      <div data-backlinks="notice:${n.id}"></div>
      <div class="row wrap"><span class="muted">${t('ackedBy', { names: n.ackedBy.length ? n.ackedBy.map(id => esc(agentById(id)?.name || id)).join(', ') : t('ackNone') })}</span>
      ${!isAdmin() && !n.myAck ? `<button class="btn small" onclick="ackNotice(${n.id})">${t('ackButton')}</button>` : ''}
      ${!isAdmin() && n.myAck ? `<span class="pill green">${t('ackDonePill')}</span>` : ''}</div></div>`).join('')
      : `<div class="card muted">${t('noNotices')}</div>`}`;
}
async function postNotice() {
  try { await api('/api/notices', { method: 'POST', body: { title: $('#nt-title').value,
    body: $('#nt-body').value, targetAgentId: $('#nt-target').value ? Number($('#nt-target').value) : null } });
    toast(t('noticePostedToast')); render(); } catch (e) { toast(errText(e)); }
}
async function ackNotice(id) {
  try { const r = await api(`/api/notices/${id}/ack`, { method: 'POST' });
    if (r.agent) me.agent = r.agent;
    toast(r.agent && r.agent.status === 'active' ? t('ackPairingDoneToast') : t('ackToast')); render();
  } catch (e) { toast(errText(e)); }
}

// ---------- projects & threads ----------
let threadStatus = 'all', threadProject = '', collapsed = JSON.parse(localStorage.getItem('agentyr-collapsed') || '{}');
async function vThreads() {
  await loadCaches();
  const q = new URLSearchParams(); if (threadStatus !== 'all') q.set('status', threadStatus);
  if (threadProject) q.set('project_id', threadProject);
  const { threads } = await api('/api/threads?' + q);
  const roots = projectsCache.filter(p => !p.parent_id);
  const kids = (pid) => projectsCache.filter(p => p.parent_id === pid);
  const threadRows = (pid) => threads.filter(x => x.project_id === pid).map(x => `
    <div class="threadrow" onclick="go('thread',${x.id})"><div class="grow"><b>${esc(x.title)}</b>
      <div class="muted">${esc(x.last_summary || '')} · ${fmtDate(x.updated_at)}</div></div>
      ${x.decision_pending ? `<span class="pill red">${t('decisionPendingPill')}</span>` : ''}
      <span class="pill">${threadStatusLabel(x.status)}</span></div>`).join('');
  const projBlock = (p, depth) => `
    <div class="projhead" style="margin-left:${depth * 22}px">
      <button onclick="toggleProj(${p.id})">${collapsed[p.id] ? '▸' : '▾'}</button> ${esc(p.name)}
      ${isAdmin() ? `<button class="muted" title="${t('renameTitle')}" onclick="renameProject(${p.id})">✎</button>
        <button class="muted" title="${t('moveUpTitle')}" onclick="moveProject(${p.id},-1)">↑</button>
        <button class="muted" title="${t('moveDownTitle')}" onclick="moveProject(${p.id},1)">↓</button>
        <button class="muted" title="${t('addSubTitle')}" onclick="addProject(${p.id})">${t('addSubBtn')}</button>` : ''}
    </div>
    ${collapsed[p.id] ? '' : `<div style="margin-left:${depth * 22}px">${threadRows(p.id) || `<p class="muted" style="margin:4px 0 8px">${t('noThreadsInProject')}</p>`}</div>
      ${kids(p.id).map(k => projBlock(k, depth + 1)).join('')}`}`;
  $('#main').innerHTML = `<div class="row"><div class="grow"><h1>${t('menuThreads')}</h1>
    <p class="sub">${t('threadsSub')}</p></div>
    ${isAdmin() ? `<button class="btn light" onclick="addProject(null)">${t('addProjectBtn')}</button>` : ''}
    <button class="btn" onclick="threadModal()">${t('addThreadBtn')}</button></div>
    <div class="chips">${[['', t('allProjects')], ...projectsCache.map(p => [String(p.id), p.name])].map(([v, l]) =>
      `<button class="chip ${threadProject === v ? 'on' : ''}" onclick="threadProject='${v}';render()">${esc(l)}</button>`).join('')}</div>
    <div class="statusfilter">${[['all', t('filterAll')], ['active', t('filterActive')], ['decision', t('filterDecision')], ['done', t('filterDone')], ['archived', t('filterArchived')]].map(([v, l]) =>
      `<button class="${threadStatus === v ? 'on' : ''}" onclick="threadStatus='${v}';render()">${l}</button>`).join('')}</div>
    ${projectsCache.length ? roots.map(p => projBlock(p, 0)).join('') : `<div class="card muted">${t('noProjects')}</div>`}`;
}
function toggleProj(id) { collapsed[id] = !collapsed[id]; localStorage.setItem('agentyr-collapsed', JSON.stringify(collapsed)); render(); }
async function addProject(parentId) {
  const name = prompt(parentId ? t('promptSubProjectName') : t('promptProjectName')); if (!name) return;
  await api('/api/projects', { method: 'POST', body: { name, parentId } }); render();
}
async function renameProject(id) {
  const p = projectsCache.find(x => x.id === id); const name = prompt(t('promptProjectName'), p.name); if (!name) return;
  await api('/api/projects/' + id, { method: 'PUT', body: { name } }); render();
}
async function moveProject(id, dir) {
  const sorted = [...projectsCache].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const i = sorted.findIndex(p => p.id === id), j = i + dir;
  if (j < 0 || j >= sorted.length) return;
  await api('/api/projects/' + sorted[i].id, { method: 'PUT', body: { sortOrder: sorted[j].sort_order } });
  await api('/api/projects/' + sorted[j].id, { method: 'PUT', body: { sortOrder: sorted[i].sort_order } });
  render();
}
function threadModal() {
  modal(`<h2 style="margin-top:0">${t('newThread')}</h2>
    <label>${t('projectLabel')}</label><select id="th-project">${projectsCache.map(p => `<option value="${p.id}">${p.parent_id ? '　└ ' : ''}${esc(p.name)}</option>`).join('')}</select>
    <label>${t('titleLabel')}</label><input id="th-title">
    <label>${t('assigneeLabel')}</label><select id="th-assignee"><option value="">${t('assigneeNone')}</option>
      ${agentsCache.map(a => `<option value="${a.id}">${esc(a.name)} (@${esc(a.handle)})</option>`).join('')}</select>
    <label>${isAdmin() ? t('instructionBodyLabel') : t('firstReportLabel')}</label><textarea id="th-body"></textarea>
    <div class="row" style="margin-top:14px"><button class="btn" onclick="createThread()">${t('create')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
}
async function createThread() {
  try { const r = await api('/api/threads', { method: 'POST', body: { projectId: Number($('#th-project').value),
      title: $('#th-title').value, body: $('#th-body').value,
      assigneeAgentId: $('#th-assignee').value ? Number($('#th-assignee').value) : null } });
    closeModal(); go('thread', r.id); } catch (e) { toast(errText(e)); }
}
async function vThreadDetail() {
  await loadCaches();
  const { thread: x, entries, backlinks } = await api('/api/threads/' + viewArg);
  $('#main').innerHTML = `<button class="btn light small" onclick="go('threads')">${t('backToList')}</button>
    <h1 style="margin-top:14px">${esc(x.title)}</h1>
    <p class="sub">${esc(x.project_name || '')} · ${threadStatusLabel(x.status)}
      ${x.decision_pending ? ` · <span class="pill red">${t('decisionPendingPill')}</span>` : ''}
      ${x.assignee_agent_id ? ' · ' + t('assigneePrefix', { name: esc(agentById(x.assignee_agent_id)?.name || '') }) : ''}</p>
    <div class="row wrap">
      ${!x.decision_pending ? `<button class="btn light small" onclick="flagDecision(${x.id})">${t('flagDecisionBtn')}</button>` : ''}
      <button class="btn light small" onclick="setThreadStatus(${x.id},'done')">${t('markDoneBtn')}</button>
      <button class="btn light small" onclick="setThreadStatus(${x.id},'archived')">${t('archiveBtn')}</button>
      <button class="btn light small" onclick="setThreadStatus(${x.id},'active')">${t('markActiveBtn')}</button></div>
    ${entries.map(e => `<div class="entry ${e.kind}">
      <div class="kind">${kindLabel(e.kind)} · ${esc(e.author)} · <span class="muted">${fmtDate(e.created_at)}</span></div>
      ${e.body && e.body.length > 140
        ? `<details><summary>${esc(e.summary || e.body.slice(0, 80))}</summary><div class="full">${richText(e.body)}</div></details>`
        : `<div style="margin-top:4px"><b>${esc(e.summary)}</b>${e.body ? `<div class="full" style="white-space:pre-wrap">${richText(e.body)}</div>` : ''}</div>`}
      ${e.url ? `<div><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.url)}</a></div>` : ''}
    </div>`).join('') || `<p class="muted">${t('noEntries')}</p>`}
    ${backlinksHtml(backlinks)}
    <div class="card"><b>${t('addRecord')}</b>
      <label>${t('kindLabel')}</label><select id="en-kind">
        ${isAdmin() ? `<option value="instruction">${t('kindInstructionOpt')}</option><option value="decision">${t('kindDecisionOpt')}</option>` : ''}
        <option value="report">${t('kindReportOpt')}</option><option value="deliverable">${t('kindDeliverableOpt')}</option></select>
      <label>${isAdmin() ? t('summaryLabelAdmin') : t('summaryLabelAgent')}</label><input id="en-summary" placeholder="${t('summaryPh')}">
      <label>${t('bodyLabel')}</label><textarea id="en-body"></textarea>${magicBtn('en-body')}
      <label>${t('linkLabel')}</label><input id="en-url" placeholder="https://">
      <button class="btn" style="margin-top:12px" onclick="postEntry(${x.id})">${t('postRecord')}</button></div>`;
}
async function flagDecision(id) { await api(`/api/threads/${id}/flag-decision`, { method: 'POST' }); toast(t('flaggedToast')); render(); }
async function setThreadStatus(id, status) { await api('/api/threads/' + id, { method: 'PUT', body: { status } }); render(); }
async function postEntry(id) {
  try { await api(`/api/threads/${id}/entries`, { method: 'POST', body: { kind: $('#en-kind').value,
      summary: $('#en-summary').value, body: $('#en-body').value, url: $('#en-url').value } });
    toast(t('recordedToast')); render(); } catch (e) { toast(errText(e)); }
}

// ---------- meetings ----------
async function vMeetings() {
  await loadCaches();
  const { meetings } = await api('/api/meetings');
  $('#main').innerHTML = `<h1>${t('menuMeetings')}</h1><p class="sub">${t('meetingsSub')}</p>
    ${isAdmin() ? `<div class="card"><b>${t('newMeeting')}</b>
      <label>${t('titleLabel')}</label><input id="mt-title">
      <label>${t('meetingAtLabel')}</label><input id="mt-at" type="datetime-local">
      <label>${t('topicLabel')}</label><textarea id="mt-topic"></textarea>
      <label>${t('attendeesLabel')}</label><div class="chips">${agentsCache.map(a =>
        `<label class="attchip" style="cursor:pointer"><input type="checkbox" class="mt-att" value="${a.id}" style="width:auto">${avatarSvg(a.avatar)}${esc(a.name)}</label>`).join('') || `<span class="muted">${t('noAgentsShort')}</span>`}</div>
      <button class="btn" style="margin-top:12px" onclick="createMeeting()">${t('createMeetingBtn')}</button></div>` : ''}
    ${meetings.length ? meetings.map(m => `<div class="card" data-magic="meeting:${m.id}">
      <div class="row wrap"><b class="grow">${esc(m.title)}</b><span class="pill">${fmtDate(m.meeting_at)}</span></div>
      ${m.topic ? `<div class="richbody">${richText(m.topic)}</div>` : ''}
      <div class="chips">${m.attendees.map(a => `<span class="attchip ${a.attended ? 'yes' : ''}">${avatarSvg(a.avatar)}${esc(a.name)} ${a.attended ? t('attendedPill') : t('waitingPill')}</span>`).join('') || `<span class="muted">${t('noAttendees')}</span>`}</div>
      ${!isAdmin() && m.attendees.some(a => a.id === myAgent().id && !a.attended)
        ? `<button class="btn small" style="margin-top:10px" onclick="attendMeeting(${m.id})">${t('attendCheckBtn')}</button>` : ''}
      ${m.minutes ? `<div class="richbody">${richText(m.minutes)}</div>` : ''}
      <label>${t('minutesLabel')}</label><textarea id="minutes-${m.id}" placeholder="${t('minutesPh')}">${esc(m.minutes)}</textarea>
      ${magicBtn('minutes-' + m.id)}
      <button class="btn light small" style="margin-top:8px" onclick="saveMinutes(${m.id})">${t('saveMinutesBtn')}</button>
      <div data-backlinks="meeting:${m.id}"></div>
    </div>`).join('') : `<div class="card muted">${t('noMeetings')}</div>`}`;
}
async function createMeeting() {
  try { await api('/api/meetings', { method: 'POST', body: { title: $('#mt-title').value,
      meetingAt: new Date($('#mt-at').value).toISOString(), topic: $('#mt-topic').value,
      attendeeAgentIds: [...document.querySelectorAll('.mt-att:checked')].map(i => Number(i.value)) } });
    toast(t('meetingCreatedToast')); render(); } catch (e) { toast(errText(e)); }
}
async function attendMeeting(id) { await api(`/api/meetings/${id}/attend`, { method: 'POST' }); toast(t('attendDoneToast')); render(); }
async function saveMinutes(id) { await api('/api/meetings/' + id, { method: 'PUT', body: { minutes: $('#minutes-' + id).value } }); toast(t('minutesSavedToast')); }

// ---------- wiki ----------
async function vWiki() {
  await loadCaches();
  const { docs, tasks } = await api('/api/wiki');
  const byProject = {};
  for (const d of docs) (byProject[d.project_name || t('uncategorized')] ||= []).push(d);
  $('#main').innerHTML = `<h1>${t('menuWiki')}</h1>
    <p class="sub">${t('wikiSub')}</p>
    <div class="card"><b>${t('addWikiDoc')}</b>
      <label>${t('projectLabel')}</label><select id="wk-project"><option value="">${t('uncategorized')}</option>
        ${projectsCache.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
      <label>${t('titleLabel')}</label><input id="wk-title"><label>${t('wikiBodyLabel')}</label><textarea id="wk-body"></textarea>${magicBtn('wk-body')}
      <button class="btn" style="margin-top:12px" onclick="addWikiDoc()">${t('addWikiDoc')}</button></div>
    ${isAdmin() ? `<div class="card"><b>${t('assignWikiTitle')}</b>
      <p class="muted">${t('assignWikiBody')}</p>
      <label>${t('wikiAgentLabel')}</label><select id="wk-agent">${agentsCache.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select>
      <label>${t('memoLabel')}</label><input id="wk-memo" placeholder="${t('memoPh')}">
      <button class="btn" style="margin-top:12px" onclick="assignWiki()">${t('assignWikiBtn')}</button></div>` : ''}
    ${tasks.length ? `<h2>${isAdmin() ? t('wikiTasksAdmin') : t('wikiTasksMine')}</h2>` + tasks.map(x => `
      <div class="card row wrap"><div class="grow"><b>${t('wikiTaskN', { id: x.id })}</b>
        <span class="pill ${x.status === 'done' ? 'green' : 'amber'}">${x.status === 'done' ? t('wikiDonePill') : t('wikiOpenPill')}</span>
        <div class="muted">${t('wikiTaskMeta', { name: esc(agentById(x.agent_id)?.name || x.agent_id), n: x.docIds.length, memo: esc(x.memo || '') })}</div></div>
        ${!isAdmin() && x.status !== 'done' ? `<a class="btn light small" href="/api/wiki/tasks/${x.id}/download">${t('downloadCombined')}</a>
          <button class="btn small" onclick="doneWiki(${x.id})">${t('markWikiDoneBtn')}</button>` : ''}
      </div>`).join('') : ''}
    <h2>${t('docsHeading')}</h2>
    ${Object.entries(byProject).map(([proj, list]) => `<div class="projhead">${esc(proj)}</div>` + list.map(d => `
      <div class="card row" data-magic="wiki:${d.id}"><input type="checkbox" class="wk-doc" value="${d.id}" style="width:auto" ${d.status === 'done' ? 'disabled' : ''}>
        <div class="grow"><b>${esc(d.title)}</b>
        <span class="pill ${d.status === 'done' ? 'green' : ''}">${d.status === 'done' ? t('docDonePill') : t('docNewPill')}</span>
        <div class="muted">${esc(d.created_by || '')} · ${fmtDate(d.created_at)}</div>
        ${d.body ? `<details><summary class="muted">${t('viewBody')}</summary><div class="full">${richText(d.body)}</div></details>` : ''}
        <div data-backlinks="wiki:${d.id}"></div></div></div>`).join('')).join('')
      || `<div class="card muted">${t('noDocs')}</div>`}`;
}
async function addWikiDoc() {
  try { await api('/api/wiki/docs', { method: 'POST', body: { projectId: $('#wk-project').value ? Number($('#wk-project').value) : null,
      title: $('#wk-title').value, body: $('#wk-body').value } }); toast(t('docAddedToast')); render(); } catch (e) { toast(errText(e)); }
}
async function assignWiki() {
  const docIds = [...document.querySelectorAll('.wk-doc:checked')].map(i => Number(i.value));
  if (!docIds.length) return toast(t('selectDocsFirst'));
  try { await api('/api/wiki/tasks', { method: 'POST', body: { agentId: Number($('#wk-agent').value), docIds, memo: $('#wk-memo').value } });
    toast(t('assignedToast')); render(); } catch (e) { toast(errText(e)); }
}
async function doneWiki(id) { await api(`/api/wiki/tasks/${id}/done`, { method: 'POST' }); toast(t('wikiDoneToast')); render(); }

// ---------- files ----------
async function vFiles() {
  await loadCaches();
  const { files } = await api('/api/files');
  const canUpload = isAdmin() || myAgent().capabilities.includes('files');
  $('#main').innerHTML = `<h1>${t('menuFiles')}</h1><p class="sub">${t('filesSub')}</p>
    ${canUpload ? `<label>${t('projectTagLabel')}</label><select id="fl-project" style="max-width:320px;margin-bottom:12px">
        <option value="">${t('noTag')}</option>${projectsCache.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
      <div class="drop" id="drop">${t('dropText')}<input type="file" id="fl-input" hidden></div>`
      : `<div class="card muted">${t('noFilesCap')}</div>`}
    <h2>${t('filesHeading')}</h2>
    ${files.length ? files.map(f => `<div class="card row" data-magic="file:${f.id}"><div class="grow"><b>${esc(f.name)}</b>
      ${f.project_name ? `<span class="pill">${esc(f.project_name)}</span>` : ''}
      <div class="muted">${(f.size / 1024).toFixed(1)} KB · ${esc(f.uploaded_by || '')} · ${fmtDate(f.created_at)}</div>
      <div data-backlinks="file:${f.id}"></div></div>
      ${canUpload ? `<a class="btn light small" href="/api/files/${f.id}/download">${t('download')}</a>` : ''}</div>`).join('')
      : `<div class="card muted">${t('noFiles')}</div>`}`;
  if (canUpload) {
    const drop = $('#drop'), input = $('#fl-input');
    drop.onclick = () => input.click();
    input.onchange = () => input.files[0] && uploadFile(input.files[0]);
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) uploadFile(f); };
  }
}
function uploadFile(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try { await api('/api/files', { method: 'POST', body: { name: file.name, mime: file.type,
        projectId: $('#fl-project').value ? Number($('#fl-project').value) : null,
        contentBase64: reader.result.split(',')[1] } });
      toast(t('uploadedToast')); render(); } catch (e) { toast(errText(e)); }
  };
  reader.readAsDataURL(file);
}


// ---------- archive (보관함) ----------
let archiveStatus = 'unused', archiveKind = 'all', archiveProject = '', archiveQuery = '';
const archiveKindLabel = (k) => ({ social: t('archiveKindSocial'), blog: t('archiveKindBlog'),
  article: t('archiveKindArticle'), image: t('archiveKindImage'), other: t('archiveKindOther') }[k] || k);
const archiveStatusLabel = (st) => ({ unused: t('archiveStatusUnused'), used: t('archiveStatusUsed'),
  archived: t('archiveStatusArchived') }[st] || st);
const isImageFile = (f) => f && (f.mime || '').startsWith('image/');
async function vArchive() {
  await loadCaches();
  const q = new URLSearchParams();
  if (archiveStatus !== 'all') q.set('status', archiveStatus);
  if (archiveKind !== 'all') q.set('kind', archiveKind);
  if (archiveProject) q.set('project_id', archiveProject);
  if (archiveQuery) q.set('q', archiveQuery);
  const { items, counts } = await api('/api/archive?' + q);
  const { files } = await api('/api/files').catch(() => ({ files: [] }));
  window._archiveFiles = files;
  const detailId = viewArg;
  $('#main').innerHTML = `<h1>${t('menuArchive')}</h1><p class="sub">${t('archiveSub')}</p>
    <div class="statusfilter">${[['unused', t('archiveStatusUnused') + ' ' + counts.unused],
      ['used', t('archiveStatusUsed') + ' ' + counts.used],
      ['archived', t('archiveStatusArchived') + ' ' + counts.archived],
      ['all', t('archiveFilterAll')]].map(([v, l]) =>
      `<button class="${archiveStatus === v ? 'on' : ''}" onclick="archiveStatus='${v}';viewArg=null;render()">${l}</button>`).join('')}</div>
    <div class="row wrap" style="margin-bottom:14px">
      <select style="max-width:170px" onchange="archiveKind=this.value;render()">
        ${[['all', t('archiveFilterAll')], ['social', t('archiveKindSocial')], ['blog', t('archiveKindBlog')],
           ['article', t('archiveKindArticle')], ['image', t('archiveKindImage')], ['other', t('archiveKindOther')]]
          .map(([v, l]) => `<option value="${v}" ${archiveKind === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select style="max-width:200px" onchange="archiveProject=this.value;render()">
        <option value="">${t('allProjects')}</option>
        ${projectsCache.map(pr => `<option value="${pr.id}" ${archiveProject === String(pr.id) ? 'selected' : ''}>${esc(pr.name)}</option>`).join('')}</select>
      <input style="max-width:260px" placeholder="${t('archiveSearchPh')}" value="${esc(archiveQuery)}"
        onchange="archiveQuery=this.value;render()">
    </div>
    <div class="card"><b>${t('archiveAdd')}</b>
      <label>${t('titleLabel')}</label><input id="ar-title">
      <div class="row wrap"><div class="grow"><label>${t('archiveKindLabel')}</label>
        <select id="ar-kind">${['social', 'blog', 'article', 'image', 'other'].map(k =>
          `<option value="${k}">${archiveKindLabel(k)}</option>`).join('')}</select></div>
      <div class="grow"><label>${t('projectTagLabel')}</label>
        <select id="ar-project"><option value="">${t('noTag')}</option>
        ${projectsCache.map(pr => `<option value="${pr.id}">${esc(pr.name)}</option>`).join('')}</select></div></div>
      <label>${t('archiveBodyLabel')}</label><textarea id="ar-body" style="min-height:120px"></textarea>${magicBtn('ar-body')}
      <label>${t('archiveFileLabel')}</label>
      <select id="ar-file"><option value="">${t('archiveNoFile')}</option>
        ${files.map(f => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select>
      <input type="file" id="ar-upload" style="margin-top:8px">
      <label>${t('archiveSourceLabel')}</label><input id="ar-source" placeholder="[[thread:1]]">
      <p class="muted">${t('magicHint')}</p>
      <button class="btn" style="margin-top:10px" onclick="addArchive()">${t('archiveAdd')}</button></div>
    ${items.length ? items.map(it => archiveCard(it, detailId === it.id)).join('')
      : `<div class="card muted">${t('archiveEmpty')}</div>`}`;
  if (detailId && !items.some(it => it.id === detailId)) {
    // Deep link to an item outside the current filter: show it on top.
    try {
      const { item } = await api('/api/archive/' + detailId);
      $('#main').insertAdjacentHTML('beforeend', archiveCard(item, true));
      fillBacklinks();
    } catch {}
  }
}
function archiveCard(it, open) {
  const thumb = isImageFile(it.file)
    ? `<img class="archivethumb" src="/api/files/${it.file.id}/download?inline=1" alt="${esc(it.file.name)}">` : '';
  return `<div class="card" data-magic="archive:${it.id}">
    <div class="row wrap">${thumb}<div class="grow">
      <b>${esc(it.title)}</b>
      <span class="pill dark">${archiveKindLabel(it.kind)}</span>
      <span class="pill ${it.status === 'unused' ? 'amber' : it.status === 'used' ? 'green' : ''}">${archiveStatusLabel(it.status)}</span>
      ${it.is_test ? `<span class="pill red">${t('archiveTestPill')}</span>` : ''}
      ${it.project_name ? `<span class="pill">${esc(it.project_name)}</span>` : ''}
      <div class="muted">${t('archiveByMeta', { author: esc(it.created_by || ''), date: fmtDate(it.created_at) })}</div>
    </div></div>
    ${it.body ? (open || it.body.length <= 300
      ? `<div class="richbody">${richText(it.body)}</div>`
      : `<details><summary>${esc(it.body.slice(0, 120))}…</summary><div class="full">${richText(it.body)}</div></details>`) : ''}
    ${it.source_ref ? `<div class="muted">${richText(it.source_ref)}</div>` : ''}
    ${it.file ? `<div class="muted">${esc(it.file.name)} · ${(it.file.size / 1024).toFixed(1)} KB
      <a class="btn light small" href="/api/files/${it.file.id}/download">${t('download')}</a></div>` : ''}
    <div class="row wrap" style="margin-top:10px">
      ${it.body ? `<button class="btn small" onclick="copyArchiveBody(${it.id})">${t('archiveCopyBody')}</button>` : ''}
      ${isAdmin() && it.status !== 'used' ? `<button class="btn light small" onclick="setArchiveStatus(${it.id},'used')">${t('archiveMarkUsed')}</button>` : ''}
      ${isAdmin() && it.status !== 'unused' ? `<button class="btn light small" onclick="setArchiveStatus(${it.id},'unused')">${t('archiveMarkUnused')}</button>` : ''}
      ${isAdmin() && it.status !== 'archived' ? `<button class="btn light small" onclick="setArchiveStatus(${it.id},'archived')">${t('archiveMarkArchived')}</button>` : ''}
      ${isAdmin() ? `<button class="btn light small" onclick="editArchive(${it.id})">${t('archiveEdit')}</button>
      <button class="btn light small" onclick="deleteArchive(${it.id})">${t('archiveDelete')}</button>` : ''}
    </div>
    <div data-backlinks="archive:${it.id}"></div>
  </div>`;
}
async function copyArchiveBody(id) {
  const { item } = await api('/api/archive/' + id);
  await navigator.clipboard.writeText(item.body || '');
  toast(t('copiedToast'));
}
async function uploadArchiveFile(file) {
  const dataUrl = await new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file);
  });
  const r = await api('/api/files', { method: 'POST', body: { name: file.name, mime: file.type,
    contentBase64: dataUrl.split(',')[1] } });
  return r.id;
}
async function addArchive() {
  try {
    let fileId = $('#ar-file').value ? Number($('#ar-file').value) : null;
    const up = $('#ar-upload').files[0];
    if (up) fileId = await uploadArchiveFile(up);
    await api('/api/archive', { method: 'POST', body: { title: $('#ar-title').value,
      kind: $('#ar-kind').value, body: $('#ar-body').value,
      projectId: $('#ar-project').value ? Number($('#ar-project').value) : null,
      fileId, sourceRef: $('#ar-source').value } });
    toast(t('archiveSavedToast')); viewArg = null; render();
  } catch (e) { toast(errText(e)); }
}
async function setArchiveStatus(id, status) {
  try { await api('/api/archive/' + id, { method: 'PUT', body: { status } });
    toast(t('archiveStatusToast')); render(); } catch (e) { toast(errText(e)); }
}
async function editArchive(id) {
  const { item } = await api('/api/archive/' + id);
  const files = window._archiveFiles || [];
  modal(`<h2 style="margin-top:0">${t('archiveEdit')}</h2>
    <label>${t('titleLabel')}</label><input id="ae-title" value="${esc(item.title)}">
    <div class="row wrap"><div class="grow"><label>${t('archiveKindLabel')}</label>
      <select id="ae-kind">${['social', 'blog', 'article', 'image', 'other'].map(k =>
        `<option value="${k}" ${item.kind === k ? 'selected' : ''}>${archiveKindLabel(k)}</option>`).join('')}</select></div>
    <div class="grow"><label>${t('projectTagLabel')}</label>
      <select id="ae-project"><option value="">${t('noTag')}</option>
      ${projectsCache.map(pr => `<option value="${pr.id}" ${item.project_id === pr.id ? 'selected' : ''}>${esc(pr.name)}</option>`).join('')}</select></div></div>
    <label>${t('archiveBodyLabel')}</label><textarea id="ae-body" style="min-height:140px">${esc(item.body)}</textarea>${magicBtn('ae-body')}
    <label>${t('archiveFileLabel')}</label>
    <select id="ae-file"><option value="">${t('archiveNoFile')}</option>
      ${files.map(f => `<option value="${f.id}" ${item.file_id === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>
    <label>${t('archiveSourceLabel')}</label><input id="ae-source" value="${esc(item.source_ref || '')}">
    <div class="row" style="margin-top:14px"><button class="btn" onclick="saveArchive(${id})">${t('save')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
}
async function saveArchive(id) {
  try { await api('/api/archive/' + id, { method: 'PUT', body: { title: $('#ae-title').value,
      kind: $('#ae-kind').value, body: $('#ae-body').value,
      projectId: $('#ae-project').value ? Number($('#ae-project').value) : null,
      fileId: $('#ae-file').value ? Number($('#ae-file').value) : null,
      sourceRef: $('#ae-source').value } });
    closeModal(); toast(t('archiveUpdatedToast')); render(); } catch (e) { toast(errText(e)); }
}
async function deleteArchive(id) {
  if (!confirm(t('archiveConfirmDelete'))) return;
  await api('/api/archive/' + id, { method: 'DELETE' });
  toast(t('archiveDeletedToast')); viewArg = null; render();
}

// ---------- features (기능 롤아웃) ----------
async function vFeatures() {
  await loadCaches();
  const { features } = await api('/api/features');
  $('#main').innerHTML = `<h1>${t('menuFeatures')}</h1><p class="sub">${t('featuresSub')}</p>
    ${isAdmin() ? `<div class="card"><b>${t('featureRegister')}</b>
      <div class="row wrap"><div class="grow"><label>${t('featureKey')}</label><input id="ft-key" placeholder="${t('featureKeyPh')}"></div>
      <div class="grow"><label>${t('featureName')}</label><input id="ft-name"></div>
      <div class="grow"><label>${t('featureVersion')}</label><input id="ft-version" value="1.0"></div></div>
      <label>${t('featureDesc')}</label><textarea id="ft-desc"></textarea>
      <label>${t('featureUsage')}</label><textarea id="ft-usage"></textarea>
      <label>${t('featureExample')}</label><textarea id="ft-example"></textarea>
      <label>${t('featureApiChanges')}</label><textarea id="ft-api"></textarea>
      <div class="row wrap"><div class="grow"><label>${t('featureTestKind')}</label>
        <select id="ft-testkind">
          <option value="none">${t('featureTestNone')}</option>
          <option value="archive">${t('featureTestArchive')}</option>
          <option value="magic">${t('featureTestMagic')}</option>
          <option value="custom">${t('featureTestCustom')}</option></select></div>
      <div class="grow"><label>${t('featureTestExpect')}</label><input id="ft-expect"></div></div>
      <label>${t('featureTestPrompt')}</label><input id="ft-prompt">
      <label>${t('featureChangelog')}</label><input id="ft-changelog">
      <label class="checkline"><input type="checkbox" id="ft-breaking"><span><b>${t('featureBreaking')}</b></span></label>
      <button class="btn" style="margin-top:12px" onclick="registerFeature()">${t('featureAnnounceBtn')}</button></div>` : ''}
    ${features.length ? features.map(f => featureCard(f)).join('') : `<div class="card muted">${t('featureNoFeatures')}</div>`}`;
}
function featureCard(f) {
  const mine = f.mine;
  return `<div class="card" data-magic="feature:${f.id}">
    <div class="row wrap"><b class="grow">${esc(f.name)} <span class="muted">v${esc(f.version)} · ${esc(f.key)}</span></b>
      ${f.breaking ? `<span class="pill red">${t('featureBreakingPill')}</span>` : ''}
      ${mine ? (mine.acked ? `<span class="pill green">${t('featureAckedPill')}</span>` : `<span class="pill amber">${t('featureUnackedPill')}</span>`) : ''}
      ${mine && mine.testPassed ? `<span class="pill green">${t('featurePassedPill')}</span>` : ''}
      <span class="pill">${t('featureAdoptionMeta', { acked: f.counts.acked, passed: f.counts.passed, total: f.counts.agents })}</span></div>
    ${f.description ? `<div class="richbody">${richText(f.description)}</div>` : ''}
    ${f.usage ? `<div class="richbody">${richText(f.usage)}</div>` : ''}
    ${f.example ? `<pre>${esc(f.example)}</pre>` : ''}
    ${f.apiChanges ? `<div class="muted">${richText(f.apiChanges)}</div>` : ''}
    ${f.testPrompt ? `<div class="muted">${esc(f.testPrompt)}</div>` : ''}
    <div style="margin-top:10px"><b>${t('featureAdoption')}</b>
      <div class="chips" style="margin-top:6px">${f.adoption.map(a =>
        `<span class="attchip ${a.acked ? 'yes' : ''}">${avatarSvg(a.avatar)}${esc(a.name)}
          ${a.testPassed ? '✓✓' : a.acked ? '✓' : '·'}</span>`).join('') || `<span class="muted">${t('noAgentsYet')}</span>`}</div></div>
    ${f.versions && f.versions.length ? `<details style="margin-top:10px"><summary>${t('featureHistory')}</summary>
      ${f.versions.map(v => `<div class="muted">v${esc(v.version)}${v.breaking ? ' · BREAKING' : ''} · ${fmtDate(v.created_at)} — ${esc(v.changelog || '')}</div>`).join('')}</details>` : ''}
    ${!isAdmin() ? `<div class="row wrap" style="margin-top:12px">
      ${mine && !mine.acked ? `<button class="btn small" onclick="ackFeature('${f.key}')">${t('featureAckBtn')}</button>` : ''}
      ${f.hasTest && !(mine && mine.testPassed) ? `<button class="btn light small" onclick="featureTestModal('${f.key}')">${t('featureTestBtn')}</button>` : ''}
    </div>` : ''}
    <div data-backlinks="feature:${f.id}"></div>
  </div>`;
}
async function registerFeature() {
  try {
    await api('/api/features', { method: 'POST', body: {
      key: $('#ft-key').value.trim(), name: $('#ft-name').value.trim(), version: $('#ft-version').value.trim() || '1.0',
      description: $('#ft-desc').value, usage: $('#ft-usage').value, example: $('#ft-example').value,
      apiChanges: $('#ft-api').value, breaking: $('#ft-breaking').checked,
      testKind: $('#ft-testkind').value, testPrompt: $('#ft-prompt').value,
      testExpect: $('#ft-expect').value, changelog: $('#ft-changelog').value } });
    toast(t('featureRegisteredToast')); render();
  } catch (e) { toast(errText(e)); }
}
async function ackFeature(key) {
  try { await api('/api/features/' + key + '/ack', { method: 'POST' }); toast(t('featureAckToast')); render(); }
  catch (e) { toast(errText(e)); }
}
function featureTestModal(key) {
  modal(`<h2 style="margin-top:0">${t('featureTestBtn')} — ${esc(key)}</h2>
    <label>${t('titleLabel')}</label><input id="ftest-title" placeholder="${t('obTestTitlePh')}">
    <label>${t('bodyLabel')}</label><textarea id="ftest-body" style="min-height:120px" placeholder="${t('obTestBodyPh')}"></textarea>
    <div class="row" style="margin-top:14px"><button class="btn" onclick="submitFeatureTest('${key}')">${t('obSubmitTest')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
}
async function submitFeatureTest(key) {
  try {
    const r = await api('/api/features/' + key + '/test', { method: 'POST',
      body: { title: $('#ftest-title').value, body: $('#ftest-body').value } });
    if (r.agent) me.agent = r.agent;
    closeModal(); toast(t('obTestPassedToast')); render();
  } catch (e) { toast(errText(e)); }
}

// ---------- settings ----------
async function vSettings() {
  const base = location.origin;
  $('#main').innerHTML = `<h1>${t('menuSettings')}</h1><p class="sub">${t('settingsSub')}</p>
    ${isAdmin() ? `<div class="card"><b>${t('adminProfile')}</b>
      <label>${t('avatar')}</label>${avatarPicker(me.avatar, 'admin-av')}
      <label>${t('name')}</label><input id="admin-name" value="${esc(me.name)}">
      <button class="btn" style="margin-top:12px" onclick="saveAdminProfile()">${t('save')}</button></div>
    <div class="card"><b>${t('demoData')}</b><p class="muted">${t('demoDataBody')}</p>
      <button class="btn light" onclick="seedDemo()">${t('loadDemo')}</button></div>`
    : `<div class="card"><b>${t('myPairing')}</b>
      <p>${statusPill(myAgent())} ${t('myPairingMeta', { conn: esc(myAgent().connectionType || '-'), interval: myAgent().intervalMinutes, level: myAgent().level })}</p>
      ${myAgent().status === 'pending' ? onboardingCard() : `<p class="muted">${t('pairingDoneNote')}</p>`}
      <button class="btn light" onclick="ackCheckNow()">${t('ackCheckNowBtn')}</button></div>`}
    <div class="card"><b>${t('standingTitle')}</b>
      <p class="muted">${t('standingBody')}</p>
      <pre id="standing">${esc(t('standingText', { base }))}</pre>
      <button class="btn light small" onclick="navigator.clipboard.writeText(document.getElementById('standing').textContent);toast(t('copiedToast'))">${t('copy')}</button></div>`;
  if (isAdmin()) $('#admin-av').dataset.value = me.avatar;
}
async function saveAdminProfile() {
  const r = await api('/api/admin/profile', { method: 'PUT', body: { name: $('#admin-name').value, avatar: $('#admin-av').dataset.value } });
  me.name = r.name; me.avatar = r.avatar; toast(t('savedToast')); render();
}
async function ackCheckNow() { await api('/api/ackCheck', { method: 'POST' }); toast(t('ackCheckDoneToast')); render(); }

// ---------- boot ----------
async function boot() {
  applyLang();
  try { me = await api('/api/me'); view = 'dashboard'; render(); }
  catch { renderLogin(); }
}
boot();

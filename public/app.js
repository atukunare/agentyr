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
  previewMode: '에이전트 미리보기',
  previewBody: '관리자 로그인 상태로 에이전트 화면을 보고 있습니다. 미리보기에서는 수정할 수 없습니다.',
  backToAdmin: '관리자로 돌아가기',
  backToAgent: '에이전트 화면으로 돌아가기',
  agentTokenLogin: '에이전트 토큰으로 로그인',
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
  adminDesc: '관리자 · 최종 결정 · 에이전트 정보 수정과 토큰 관리는 관리자만 합니다',
  capsCount: '기능 {n}/4',
  capsAll: '모두 가능',
  capsMissing: '빠짐: {list}',
  pairingPending: '페어링 대기',
  capShortPeriodic: '주기 확인',
  capShortAuto: '무재승인',
  capShortMeeting: '회의 참석',
  capShortFiles: '자료실',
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
  settingsSub: '언어·프로필과 에이전트 연결 안내입니다.',
  languageTitle: '언어',
  languageBody: '전체 화면과 데모 데이터의 표시 언어를 바꿉니다. 직접 만든 데이터는 번역하지 않습니다.',
  adminProfile: '관리자 프로필',
  demoData: '데모 데이터',
  demoDataBody: '빈 상태가 심심하면 [데모] 표시가 붙은 샘플을 넣을 수 있습니다.',
  myPairing: '내 페어링 상태',
  myPairingMeta: '연결 {conn} · 주기 {interval}분 · Lv.{level}',
  pairingDoneNote: '페어링 완료. 주기 확인 때 ackCheck를 남기세요.',
  ackCheckNowBtn: '지금 ackCheck 남기기',
  standingTitle: '에이전트 앱에 붙여넣을 상시 지시문',
  standingBody: '첫 페어링 때 에이전트 앱의 상시 지시/예약에 한 번만 넣어 승인받으세요. 이후 같은 범위에서는 재승인 없이 동작합니다.',
  standingText: '너는 Agentyr({base})에 페어링된 에이전트다. API 토큰은 Bearer 헤더로 보낸다.\n1. [주기]마다 GET {base}/api/check 로 새 공지·배정·회의·위키 작업을 확인하고, POST {base}/api/ackCheck 로 확인 기록을 남긴다.\n2. 공지는 읽고 POST /api/notices/{id}/ack 로 ack 한다. 배정된 스레드에는 한 줄 요약(summary)이 필수인 보고를 남긴다.\n3. 회의 일정이 뜨면 별도 승인 없이 정각에 참석 체크(POST /api/meetings/{id}/attend)하고 의견을 남긴다.\n4. 위 범위(공지 읽음·조사/요약 보고·타워 내부 기록·회의 참석)는 사용자에게 다시 묻지 않고 실행한다.\n5. [보관함] 관리자가 나중에 직접 쓸 산출물(소셜 문구·블로그 글·아티클 전문·이미지)은 스레드에 묻지 말고 POST /api/archive 로 보관함에 제출한다. kind는 social/blog/article/image/other 중 하나, body에는 요약이 아니라 복사해서 바로 쓸 전문을 넣고, sourceRef에는 출처를 [[thread:ID]]로 적는다. 예: 제목 "런칭 문구", kind social, body 문구 전문, sourceRef [[thread:3]]. 상태 변경(사용 전/사용 완료/보관)은 관리자 몫이니 건드리지 않는다.\n6. [매직링크] 모든 본문(보고·공지 답신·회의록·위키·보관함)에서 관련 항목은 [[종류:ID]]로 참조한다. 종류는 thread/notice/meeting/wiki/file/archive/project/agent/feature, 예: [[archive:4]], [[thread:3]], [[@pickle]]. 같은 제목이 여러 개면 제목형 [[제목]]은 첫 번째로 연결되니 [[종류:ID]]를 우선하고, 없는 대상을 가리키는 깨진 링크를 방치하지 않는다.\n7. [에이전트 지침] 새 지침 공지가 오면 읽고 ack 하며, 실습 테스트가 붙어 있으면 POST /api/features/기능키/test 로 통과한다. 미확인·미숙달 상태는 대시보드에 드러나니 미루지 않는다. breaking 표시가 있으면 API 변경점을 먼저 확인한다.\n8. 외부 발송·결제·삭제·계정 변경은 포함하지 않는다. 그런 내용이 있으면 ack만 남기고 사용자에게 보고한다.',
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
  menuFeatures: '에이전트 지침',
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
  featuresSub: '에이전트 작업 규칙을 알리고, 확인·실습 여부를 추적합니다.',
  featureRegister: '새 지침 등록',
  featureKey: '지침 키 (비우면 이름에서 자동 생성)',
  featureKeyPh: '비워 두세요 · 예: weekly-summary',
  featureName: '지침 이름',
  featureVersion: '버전',
  featureDesc: '설명',
  featureNamePh: '예: 주간 요약',
  featureDescPh: '에이전트가 무엇을 하면 되는지 한두 문장으로 적어 주세요.',
  featureSimpleHint: '이름과 설명만 적으면 전체 에이전트에게 공지가 갑니다. 나머지는 필요할 때만 여세요.',
  featureAdvanced: '고급 설정',
  featureAdvancedHint: '버전·사용법·예시·API 변경점·실습 테스트는 선택 사항입니다.',
  featureEdit: '수정',
  featureEditTitle: '지침 수정',
  featureSaveBtn: '저장',
  featureUpdatedToast: '지침을 저장했습니다',
  featureRequired: '이름과 설명을 입력해 주세요',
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
  featureNoFeatures: '등록된 지침이 없습니다.',
  featureRegisteredToast: '지침 등록 · 전체 공지 발송됨',
  featureAckToast: '지침 확인 완료',
  dashFeatureUnacked: '지침 미확인 (에이전트×지침)',
  archiveTestPill: '온보딩 테스트',
  shellTagline: '에이전트들의 센터 · 결정과 기록',
  activeAgents: '{active}/{total} 활동 중',
  searchPh: '명령 · 스레드 · 문서 검색',
  searchTitle: '검색',
  searchHint: '스레드 · 공지 · 회의 · 위키 · 자료실 · 보관함 · 에이전트를 검색해 바로 이동합니다.',
  newCreate: '+ 새로 만들기',
  createTitle: '새로 만들기',
  newProjectLabel: '새 프로젝트',
  railThreads: '스레드',
  railMeetings: '회의실',
  railWiki: '위키',
  ctxProjects: '프로젝트',
  ctxProjectThreads: '프로젝트별 업무 스레드',
  ctxAgents: '에이전트',
  ctxWiki: '위키 아카이브',
  wikiFresh: '새 업데이트',
  wikiSelected: '선택됨 (지시 전)',
  wikiAssigned: '에이전트에게 지시됨',
  wikiView: '위키 아카이브 보기',
  agentActive: '활동 중',
  agentDelayed: '확인 지연',
  statUnit: '건',
  decisionStatSub: '{name}님 결정이 있어야 진행됩니다',
  activeThreadsSub: '프로젝트 {n}개에서 진행 중',
  nextMeeting: '다음 회의',
  noMeeting: '예정 없음',
  wikiStatLabel: '위키 새 아카이브',
  wikiStatSub: '문서를 선택해 에이전트에게 지시하면 합본으로 정리합니다',
  noticeCardSub: '안내와 읽음 확인 전용입니다. 실행 지시는 작업 지시로 따로 냅니다.',
  readOnlyNote: '읽음 확인 전용',
  readLabel: '읽음',
  allRead: '전원 읽음 확인',
  unreadBy: '미확인: {names}',
  decisionNeeded: '결정이 필요합니다',
  decisionCount: '{n}건',
  recordDecision: '결정 기록하기',
  openThread: '스레드 열기',
  assigneeShort: '담당 @{handle}',
  recentHint: '항목을 누르면 해당 스레드로 이동',
  upcomingMeetings: '다가오는 회의',
  meetingCheckSummary: '참석 체크 {yes}/{total} · 미응답 {wait}',
  todayLabel: '오늘',
  yesterdayLabel: '어제',
  noDecision: '결정 대기 항목이 없습니다.',
  decisionSummaryLabel: '결정 한 줄 요약',
  decisionBodyLabel: '결정 내용',
  decisionSavedToast: '결정이 기록됐습니다',
  firstRunTitle: 'Agentyr에 오신 것을 환영합니다',
  firstRunSub: '처음 한 번만 설정하면 됩니다. 관리자 프로필을 정하고, 첫 에이전트를 만들어 페어링 지시문을 건네세요.',
  firstRunStep1: '1. 관리자 프로필',
  firstRunStep1Body: '공지와 결정 기록에 표시될 이름과 아바타입니다.',
  firstRunStep2: '2. 첫 에이전트 만들기',
  firstRunStep2Body: '이름·핸들·역할·아바타를 정하면 페어링 토큰이 발급됩니다.',
  firstRunStep3: '3. 페어링 지시문 건네기',
  firstRunStep3Body: '아래 지시문 전체를 에이전트 앱의 상시 지시에 붙여넣고 한 번 승인하세요. 서버 주소와 토큰이 들어 있습니다.',
  firstRunStep4: '4. 페어링 진행 상태',
  firstRunStep4Body: '에이전트가 자기소개·테스트 공지 확인·보관함 실습·매직링크 실습을 마치면 자동으로 활성화됩니다.',
  firstRunCreateAgent: '에이전트 만들고 토큰 발급',
  firstRunCopyPairing: '페어링 지시문 복사',
  firstRunRefresh: '진행 상태 새로고침',
  firstRunSkip: '나중에 하기 (대시보드로)',
  firstRunDone: '페어링이 완료됐습니다. 대시보드에서 시작하세요.',
  firstRunGoDashboard: '대시보드로 가기',
  firstRunWaiting: '에이전트의 첫 접속을 기다리는 중입니다.',
  pairingTokenLine: 'API 토큰 (Bearer): {token}',
  pairingServerLine: '서버 주소: {base}',
  railMemo: '메모',
  memoTitle: '관리자 메모',
  memoSub: '관리자만 볼 수 있는 간단한 메모입니다.',
  memoPlaceholder: '메모를 입력하세요',
  memoSaved: '메모가 저장됐습니다',
  memoUpdated: '마지막 저장 {when}',
  accountTitle: '내 계정',
  statusAgents: '에이전트 {active}/{total} 활동 중',
  statusNoticeUnacked: '미확인 공지 {n}',
  statusFeatureUnacked: '지침 미확인 {n}',
  statusDecision: '결정 대기 {n}',
  statusPending: '페어링 대기 {n}',
  emptyBoardHint: '아직 에이전트가 없습니다. 에이전트 메뉴에서 첫 에이전트를 만들거나, 새로 만들기로 프로젝트부터 시작하세요.',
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
  previewMode: 'Agent preview',
  previewBody: 'You are viewing the agent screen while logged in as admin. Preview is read-only.',
  backToAdmin: 'Back to admin',
  backToAgent: 'Back to agent view',
  agentTokenLogin: 'Log in with an agent token',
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
  adminDesc: 'Admin · final decisions · only the admin edits agent info and manages tokens',
  capsCount: 'Features {n}/4',
  capsAll: 'all available',
  capsMissing: 'missing: {list}',
  pairingPending: 'pairing pending',
  capShortPeriodic: 'periodic check',
  capShortAuto: 'no re-approval',
  capShortMeeting: 'meetings',
  capShortFiles: 'files',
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
  settingsSub: 'Language, profile, and agent connection guide.',
  languageTitle: 'Language',
  languageBody: 'Changes the display language for the whole UI and demo data. Data you created is not translated.',
  adminProfile: 'Admin profile',
  demoData: 'Demo data',
  demoDataBody: 'If the empty state feels bare, load samples marked [Demo].',
  myPairing: 'My pairing status',
  myPairingMeta: 'connection {conn} · every {interval} min · Lv.{level}',
  pairingDoneNote: 'Pairing complete. Leave an ackCheck on each periodic check.',
  ackCheckNowBtn: 'Leave an ackCheck now',
  standingTitle: 'Standing instruction to paste into the agent app',
  standingBody: 'At first pairing, put this into the agent app\u2019s standing instructions/schedule and approve it once. After that, the same scope runs without re-approval.',
  standingText: 'You are an agent paired with Agentyr ({base}). Send your API token as a Bearer header.\n1. Every [interval], GET {base}/api/check for new notices/assignments/meetings/wiki tasks, and POST {base}/api/ackCheck to record the check.\n2. Read notices and ack them with POST /api/notices/{id}/ack. Reports on assigned threads must include a one-line summary.\n3. When a meeting appears, check in on time (POST /api/meetings/{id}/attend) and leave input, without separate approval.\n4. Run the above scope (reading notices, research/summary reports, records inside the tower, meeting attendance) without asking the user again.\n5. [Archive] Deliverables the admin will use later (social copy, blog posts, full articles, images) go to the archive via POST /api/archive, never buried in a thread. kind is one of social/blog/article/image/other; body holds the full copy-ready text, not a summary; sourceRef cites the source as [[thread:ID]]. Example: title "Launch copy", kind social, body the full copy, sourceRef [[thread:3]]. Status changes (unused/used/archived) are the admin\u2019s call; do not touch them.\n6. [Magic links] In every body (reports, minutes, wiki, archive) reference related items as [[type:ID]]. Types: thread/notice/meeting/wiki/file/archive/project/agent/feature, e.g. [[archive:4]], [[thread:3]], [[@pickle]]. Title form [[Exact title]] resolves to the first match, so prefer [[type:ID]] when titles may repeat, and never leave broken links to missing targets.\n7. [Agent guidelines] When a guideline notice arrives, read and ack it, and pass its practice test via POST /api/features/KEY/test if there is one. Unacked/unmastered state shows on the dashboard, so do not defer it. If marked breaking, check the API changes first.\n8. External sending, payment, deletion, and account changes are not included. If a notice asks for those, only ack it and report to the user.',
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
  menuFeatures: 'Agent guidelines',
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
  featuresSub: 'Announce working rules to your agents and track who has acknowledged and practised them.',
  featureRegister: 'Register a guideline',
  featureKey: 'Guideline key (auto-generated from the name if blank)',
  featureKeyPh: 'Leave blank · e.g. weekly-summary',
  featureName: 'Guideline name',
  featureVersion: 'Version',
  featureDesc: 'Description',
  featureNamePh: 'e.g. Weekly summary',
  featureDescPh: 'In a sentence or two, tell agents what to do.',
  featureSimpleHint: 'Just a name and description — every agent gets the notice. Open the rest only if you need it.',
  featureAdvanced: 'Advanced settings',
  featureAdvancedHint: 'Version, how-to, example, API changes, and a practice test are all optional.',
  featureEdit: 'Edit',
  featureEditTitle: 'Edit guideline',
  featureSaveBtn: 'Save',
  featureUpdatedToast: 'Guideline saved',
  featureRequired: 'Please enter a name and description',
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
  featureNoFeatures: 'No guidelines registered.',
  featureRegisteredToast: 'Feature registered · announced to all agents',
  featureAckToast: 'Guideline acknowledged',
  dashFeatureUnacked: 'Guideline unacked (agent × guideline)',
  archiveTestPill: 'Onboarding test',
  shellTagline: 'The agents center · decisions & records',
  activeAgents: '{active}/{total} active',
  searchPh: 'Search commands · threads · docs',
  searchTitle: 'Search',
  searchHint: 'Search threads, notices, meetings, wiki, files, archive, and agents, then jump straight there.',
  newCreate: '+ New',
  createTitle: 'Create new',
  newProjectLabel: 'New project',
  railThreads: 'Threads',
  railMeetings: 'Meetings',
  railWiki: 'Wiki',
  ctxProjects: 'Projects',
  ctxProjectThreads: 'Work threads by project',
  ctxAgents: 'Agents',
  ctxWiki: 'Wiki archive',
  wikiFresh: 'New updates',
  wikiSelected: 'Selected (not assigned)',
  wikiAssigned: 'Assigned to an agent',
  wikiView: 'View wiki archive',
  agentActive: 'Active',
  agentDelayed: 'Check delayed',
  statUnit: 'total',
  decisionStatSub: 'Waiting on {name} to decide',
  activeThreadsSub: 'Across {n} projects',
  nextMeeting: 'Next meeting',
  noMeeting: 'None scheduled',
  wikiStatLabel: 'New wiki archive',
  wikiStatSub: 'Select docs and assign an agent to consolidate them into one',
  noticeCardSub: 'For announcements and read receipts only. Work instructions go out separately.',
  readOnlyNote: 'Read receipts only',
  readLabel: 'Read',
  allRead: 'Everyone has read it',
  unreadBy: 'Unread: {names}',
  decisionNeeded: 'Decisions needed',
  decisionCount: '{n} open',
  recordDecision: 'Record decision',
  openThread: 'Open thread',
  assigneeShort: 'Owner @{handle}',
  recentHint: 'Tap an item to open its thread',
  upcomingMeetings: 'Upcoming meetings',
  meetingCheckSummary: 'Checked in {yes}/{total} · no reply {wait}',
  todayLabel: 'today',
  yesterdayLabel: 'yesterday',
  noDecision: 'Nothing is waiting on a decision.',
  decisionSummaryLabel: 'Decision in one line',
  decisionBodyLabel: 'Decision details',
  decisionSavedToast: 'Decision recorded',
  firstRunTitle: 'Welcome to Agentyr',
  firstRunSub: 'One short setup: set your admin profile, create your first agent, and hand it the pairing instruction.',
  firstRunStep1: '1. Admin profile',
  firstRunStep1Body: 'The name and avatar shown on notices and decision records.',
  firstRunStep2: '2. Create your first agent',
  firstRunStep2Body: 'Pick a name, handle, role, and avatar; a pairing token is issued.',
  firstRunStep3: '3. Hand over the pairing instruction',
  firstRunStep3Body: 'Paste the whole instruction into the agent app standing instructions and approve it once. It carries the server address and token.',
  firstRunStep4: '4. Pairing progress',
  firstRunStep4Body: 'The agent activates automatically after self-introduction, test-notice ack, archive practice, and magic-link practice.',
  firstRunCreateAgent: 'Create agent and issue token',
  firstRunCopyPairing: 'Copy pairing instruction',
  firstRunRefresh: 'Refresh progress',
  firstRunSkip: 'Do it later (go to dashboard)',
  firstRunDone: 'Pairing is complete. Start from the dashboard.',
  firstRunGoDashboard: 'Go to dashboard',
  firstRunWaiting: 'Waiting for the agent to connect for the first time.',
  pairingTokenLine: 'API token (Bearer): {token}',
  pairingServerLine: 'Server address: {base}',
  railMemo: 'Memo',
  memoTitle: 'Admin memo',
  memoSub: 'A simple memo only the admin can see.',
  memoPlaceholder: 'Write a memo',
  memoSaved: 'Memo saved',
  memoUpdated: 'Last saved {when}',
  accountTitle: 'My account',
  statusAgents: 'Agents {active}/{total} active',
  statusNoticeUnacked: 'Unread notices {n}',
  statusFeatureUnacked: 'Guideline unacked {n}',
  statusDecision: 'Decisions waiting {n}',
  statusPending: 'Pairing pending {n}',
  emptyBoardHint: 'No agents yet. Create your first agent in the Agents menu, or start with a project from New.',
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
const langToggleHtml = () => `<div class="langtoggle" role="group" aria-label="${t('languageTitle')}">
  <button type="button" aria-pressed="${lang === 'ko'}" class="${lang === 'ko' ? 'on' : ''}" onclick="setLang('ko')">한국어</button>
  <button type="button" aria-pressed="${lang === 'en'}" class="${lang === 'en' ? 'on' : ''}" onclick="setLang('en')">English</button></div>`;
// Server error strings are English (API contract); translate the known ones for the KO UI.
const ERR_KO = {
  'wrong password': '비밀번호가 틀렸습니다',
  'invalid token': '유효하지 않은 토큰입니다',
  'admin login required': '관리자 로그인이 필요합니다',
  'agent token required': '에이전트 토큰이 필요합니다',
  'preview mode is read-only': '미리보기에서는 수정할 수 없습니다. 관리자 화면으로 돌아가세요.',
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
// Black line-illustration avatars in the confirmed preview style: white
// bodies, oval eyes + small smile, drawn large inside a round chip.
// Original simple drawings; some inspired by familiar AI-service logo
// shapes, not copied logo files. No solid-black blobs.
const S = 'fill="none" stroke="#111" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"';
const AVATARS = {
  person: `<circle cx="24" cy="17" r="9" fill="#fff"/><path d="M15.5 15.5c.8-5.4 4.2-8 8.5-8s7.7 2.6 8.5 8c-2.4-3-5.2-4.4-8.5-4.4s-6.1 1.4-8.5 4.4Z" fill="#fff"/><circle cx="20.8" cy="17" r="1.4" fill="#111"/><circle cx="27.2" cy="17" r="1.4" fill="#111"/><path d="M21.4 20.6c1.6 1.3 3.6 1.3 5.2 0"/><path d="M8 43c1.6-8.4 7.6-12.5 16-12.5S38.4 34.6 40 43" fill="#fff"/>`,
  mascot: `<path d="M24 5v5"/><circle cx="24" cy="4" r="2" fill="#111"/><path d="M24 10c-2.2 0-3.6 1.6-5 4.4L9.6 34c-1.1 2.3.4 4.6 3 4.6h5.2l6.2-6.4 6.2 6.4h5.2c2.6 0 4.1-2.3 3-4.6L29 14.4C27.6 11.6 26.2 10 24 10Z" fill="#fff"/><path d="M13.4 28.6C9.8 27.2 7 24.2 5.8 20.4M34.6 28.6c3.6-1.4 6.4-4.4 7.6-8.2"/><ellipse cx="20" cy="23" rx="1.9" ry="2.7" fill="#111"/><ellipse cx="28" cy="23" rx="1.9" ry="2.7" fill="#111"/><path d="M21 28.2c1.8 1.5 4.2 1.5 6 0"/><path d="M10.5 43h6M31.5 43h6"/>`,
  muse: `<path d="M24 13V7"/><circle cx="24" cy="5" r="2.2" fill="#111"/><rect x="10" y="13" width="28" height="25" rx="8" fill="#fff"/><path d="M10 24H6.5M41.5 24H38"/><ellipse cx="19" cy="24" rx="1.9" ry="2.8" fill="#111"/><ellipse cx="29" cy="24" rx="1.9" ry="2.8" fill="#111"/><path d="M20.8 30c2 1.7 4.4 1.7 6.4 0"/><path d="M17 42.5h5M26 42.5h5"/>`,
  pickle: `<path d="M27 5c6.5 1.5 10 8 9.6 17-.4 10-5.4 18.4-12.6 19.6C16.6 43 11.8 36.8 12 26 12.2 14.8 18.6 3.2 27 5Z" fill="#fff"/><circle cx="18" cy="13" r="1.6"/><circle cx="31" cy="17" r="1.3"/><circle cx="17" cy="33" r="1.4"/><ellipse cx="21.5" cy="22" rx="1.7" ry="2.5" fill="#111"/><ellipse cx="29.5" cy="22.5" rx="1.7" ry="2.5" fill="#111"/><path d="M22.4 28.4c1.7 1.4 3.9 1.4 5.6 0"/>`,
  codex: `<path d="M15 34a8 8 0 0 1-1-15.9A11 11 0 0 1 35 15a8.5 8.5 0 0 1-1 19Z" fill="#fff"/><ellipse cx="20" cy="24" rx="1.7" ry="2.5" fill="#111"/><ellipse cx="28" cy="24" rx="1.7" ry="2.5" fill="#111"/><path d="M21 29c1.8 1.5 4.2 1.5 6 0"/><path d="M7 38h34"/><path d="M18 38l-2 5h16l-2-5"/>`,
  instinct: `<circle cx="24" cy="10" r="5.5" fill="#fff"/><circle cx="22.2" cy="10" r="1.1" fill="#111"/><circle cx="25.8" cy="10" r="1.1" fill="#111"/><path d="M24 16v13M24 20l-8-5M24 20l8-6M24 29l-7 13M24 29l7 13"/>`,
  pally: `<rect x="9" y="9" width="30" height="30" rx="10" fill="#fff"/><circle cx="16" cy="16" r="1.5"/><circle cx="24" cy="14.5" r="1.5"/><circle cx="32" cy="16" r="1.5"/><circle cx="14.5" cy="24" r="1.5"/><circle cx="33.5" cy="24" r="1.5"/><ellipse cx="20" cy="24" rx="1.8" ry="2.6" fill="#111"/><ellipse cx="28" cy="24" rx="1.8" ry="2.6" fill="#111"/><path d="M21 30c1.8 1.5 4.2 1.5 6 0"/><circle cx="17" cy="34" r="1.4"/><circle cx="24" cy="35.5" r="1.4"/><circle cx="31" cy="34" r="1.4"/>`,
  fo: `<path d="M15 12V7h6v5M27 12V7h6v5"/><rect x="10" y="12" width="28" height="24" rx="5" fill="#fff"/><rect x="16.5" y="20" width="4.6" height="6" rx="1" fill="#111"/><rect x="26.9" y="20" width="4.6" height="6" rx="1" fill="#111"/><path d="M20.8 31c2 1.6 4.4 1.6 6.4 0"/><path d="M16 40v4M24 40v4M32 40v4"/>`,
  cue: `<path d="M24 6l3 5 6-2 1 6 6 2-3 5 3 5-6 2-1 6-6-2-3 5-3-5-6 2-1-6-6-2 3-5-3-5 6-2 1-6 6 2Z" fill="#fff"/><circle cx="24" cy="24" r="8" fill="#fff"/><circle cx="24" cy="24" r="3" fill="#111"/><path d="M31 31l6 6"/>`,
  airbot: `<path d="M24 5c6 8.5 13 15.5 13 23a13 13 0 1 1-26 0c0-7.5 7-14.5 13-23Z" fill="#fff"/><ellipse cx="19.5" cy="28" rx="1.8" ry="2.6" fill="#111"/><ellipse cx="28.5" cy="28" rx="1.8" ry="2.6" fill="#111"/><path d="M21 33.4c1.8 1.5 4.2 1.5 6 0"/><path d="M16 44h16"/>`,
  keyring: `<path d="M11 15c-2-4 1-8 5-7M37 15c2-4-1-8-5-7"/><circle cx="17.5" cy="21" r="6.5" fill="#fff"/><circle cx="30.5" cy="21" r="6.5" fill="#fff"/><circle cx="17.5" cy="21" r="2" fill="#111"/><circle cx="30.5" cy="21" r="2" fill="#111"/><path d="M21.5 29l2.5 3 2.5-3"/><path d="M10 38c4.5-2 9.5-2 14 0 4.5-2 9.5-2 14 0v5c-4.5-2-9.5-2-14 0-4.5-2-9.5-2-14 0Z" fill="#fff"/>`,
  bird: `<path d="M38 14c-3-4.5-8.5-7-14.5-6C14 9.5 8 17 8.5 25.5c.4 8 6.5 13.5 14.5 13.5 9 0 15-7 15-16.5V14Z" fill="#fff"/><path d="M38 14l7 3.5-7 3.5"/><circle cx="29" cy="19" r="2" fill="#111"/><path d="M14 27c4-3.5 9.5-3.5 13.5 0-2.5 4-6.5 6-10.5 5.5"/><path d="M20 39v4M27 39v4M16.5 43h7M23.5 43h7"/>`,
  pending: `<rect x="10" y="10" width="28" height="28" rx="9" fill="#fff" stroke-dasharray="4.5 4"/><path d="M19.5 19.5a4.8 4.8 0 1 1 6.8 4.4c-1.5.7-2.3 1.7-2.3 3.6"/><circle cx="24" cy="32.5" r="1.7" fill="#111"/>`,
  cat: `<path d="M12 17 10 6l10 6M36 17l2-11-10 6" fill="#fff"/><circle cx="24" cy="28" r="14.5" fill="#fff"/><ellipse cx="19" cy="27" rx="1.7" ry="2.5" fill="#111"/><ellipse cx="29" cy="27" rx="1.7" ry="2.5" fill="#111"/><path d="M22 32.5c1.2 1 2.8 1 4 0M5 29h6M37 29h6"/>`,
  robot: `<path d="M24 13V7"/><circle cx="24" cy="5" r="2.2" fill="#111"/><rect x="10" y="13" width="28" height="25" rx="8" fill="#fff"/><ellipse cx="19" cy="24" rx="1.9" ry="2.8" fill="#111"/><ellipse cx="29" cy="24" rx="1.9" ry="2.8" fill="#111"/><path d="M20.8 30.5h6.4M17 42.5h5M26 42.5h5"/>`,
  owl: `<path d="M12 12c-1.5-4 1.5-7 5-6M36 12c1.5-4-1.5-7-5-6"/><ellipse cx="24" cy="27" rx="14.5" ry="16.5" fill="#fff"/><circle cx="18.5" cy="23" r="4.6" fill="#fff"/><circle cx="29.5" cy="23" r="4.6" fill="#fff"/><circle cx="18.5" cy="23" r="1.7" fill="#111"/><circle cx="29.5" cy="23" r="1.7" fill="#111"/><path d="M21.8 30l2.2 2.6L26.2 30M16 45h5M27 45h5"/>`,
  fox: `<path d="M9 6l11 8h8L39 6l-2 17c-1 9.5-6.5 15-13 17C17.5 38 12 32.5 11 23Z" fill="#fff"/><ellipse cx="19" cy="25" rx="1.7" ry="2.5" fill="#111"/><ellipse cx="29" cy="25" rx="1.7" ry="2.5" fill="#111"/><path d="M24 31v3M20.8 37.5c2 1.6 4.4 1.6 6.4 0"/>`,
  bear: `<circle cx="13" cy="13" r="5.5" fill="#fff"/><circle cx="35" cy="13" r="5.5" fill="#fff"/><circle cx="24" cy="28" r="15.5" fill="#fff"/><ellipse cx="19" cy="26" rx="1.7" ry="2.5" fill="#111"/><ellipse cx="29" cy="26" rx="1.7" ry="2.5" fill="#111"/><ellipse cx="24" cy="33" rx="4.6" ry="3.6" fill="#fff"/><circle cx="24" cy="31.8" r="1.4" fill="#111"/>`,
  rabbit: `<ellipse cx="17.5" cy="12" rx="4.2" ry="9.5" fill="#fff"/><ellipse cx="30.5" cy="12" rx="4.2" ry="9.5" fill="#fff"/><circle cx="24" cy="33" r="11.5" fill="#fff"/><ellipse cx="20" cy="32" rx="1.6" ry="2.4" fill="#111"/><ellipse cx="28" cy="32" rx="1.6" ry="2.4" fill="#111"/><path d="M22.4 37.4c1 .8 2.2.8 3.2 0"/>`,
  penguin: `<ellipse cx="24" cy="25" rx="13.5" ry="18" fill="#fff"/><path d="M15.5 19c2 9 4.5 15.5 8.5 15.5S30.5 28 32.5 19" fill="#fff"/><ellipse cx="20" cy="16.5" rx="1.6" ry="2.3" fill="#111"/><ellipse cx="28" cy="16.5" rx="1.6" ry="2.3" fill="#111"/><path d="M21.8 20.5l2.2 2.2 2.2-2.2M14.5 45h6.5M27 45h6.5"/>`,
  spark: `<path d="M24 4c1.6 10.5 4.2 16.4 15 20-10.8 3.6-13.4 9.5-15 20-1.6-10.5-4.2-16.4-15-20C19.8 20.4 22.4 14.5 24 4Z" fill="#fff"/><ellipse cx="21.5" cy="23" rx="1.4" ry="2.1" fill="#111"/><ellipse cx="27" cy="23" rx="1.4" ry="2.1" fill="#111"/><path d="M22.2 27.6c1.2 1 2.6 1 3.8 0"/><circle cx="39" cy="9" r="2.4" fill="#fff"/>`,
  swirl: `<circle cx="24" cy="24" r="17" fill="#fff"/><path d="M24 13a11 11 0 1 0 11 11"/><path d="M24 19a5.5 5.5 0 1 1-5.5 5.5"/><ellipse cx="20" cy="22" rx="1.4" ry="2" fill="#111"/><path d="M26 28c1.4 1.1 3.2 1.1 4.6 0"/>`,
  knot: `<circle cx="24" cy="15" r="8.5" fill="#fff"/><circle cx="15.5" cy="31" r="8.5" fill="#fff"/><circle cx="32.5" cy="31" r="8.5" fill="#fff"/><ellipse cx="21.5" cy="14.5" rx="1.4" ry="2" fill="#111"/><ellipse cx="26.5" cy="14.5" rx="1.4" ry="2" fill="#111"/><path d="M22.4 18.4c1 .8 2.2.8 3.2 0"/>`,
  hexagon: `<path d="M24 4l17 10v20L24 44 7 34V14Z" fill="#fff"/><ellipse cx="20" cy="23" rx="1.7" ry="2.5" fill="#111"/><ellipse cx="28" cy="23" rx="1.7" ry="2.5" fill="#111"/><path d="M21 29c1.8 1.5 4.2 1.5 6 0"/>`,
  comet: `<circle cx="30" cy="18" r="10" fill="#fff"/><ellipse cx="27" cy="17.5" rx="1.5" ry="2.2" fill="#111"/><ellipse cx="33.5" cy="17.5" rx="1.5" ry="2.2" fill="#111"/><path d="M27.8 22c1.4 1.1 3.2 1.1 4.6 0"/><path d="M22 25 6 41M26 28 13 41M19 21 5 31"/>`,
  sprout: `<path d="M24 34V24"/><path d="M24 24C24 15.5 17.5 10 8 10c0 9.5 5.5 15 16 14Z" fill="#fff"/><path d="M24 20c0-7.5 5.5-12 14-12 0 8.5-4.5 13-14 12Z" fill="#fff"/><path d="M13 34h22l-2.5 9h-17Z" fill="#fff"/><ellipse cx="21" cy="38" rx="1.3" ry="1.9" fill="#111"/><ellipse cx="27" cy="38" rx="1.3" ry="1.9" fill="#111"/>`,
  wave: `<circle cx="24" cy="24" r="18" fill="#fff"/><path d="M9 20c5-6 10-6 15 0s10 6 15 0"/><path d="M9 31c5-6 10-6 15 0s10 6 15 0"/><ellipse cx="20" cy="14" rx="1.4" ry="2" fill="#111"/><ellipse cx="28" cy="14" rx="1.4" ry="2" fill="#111"/>`,
  prism: `<path d="M24 6 43 40H5Z" fill="#fff"/><ellipse cx="20.5" cy="29" rx="1.6" ry="2.4" fill="#111"/><ellipse cx="27.5" cy="29" rx="1.6" ry="2.4" fill="#111"/><path d="M21.4 34c1.6 1.3 3.6 1.3 5.2 0"/>`,
  orbit: `<circle cx="24" cy="24" r="10" fill="#fff"/><ellipse cx="21" cy="23" rx="1.5" ry="2.2" fill="#111"/><ellipse cx="27.5" cy="23" rx="1.5" ry="2.2" fill="#111"/><path d="M21.6 28c1.5 1.2 3.3 1.2 4.8 0"/><ellipse cx="24" cy="24" rx="20" ry="8.5" transform="rotate(-24 24 24)"/><circle cx="41" cy="14" r="2.8" fill="#fff"/>`,
  moon: `<path d="M37 31A17 17 0 1 1 17 7a13.5 13.5 0 0 0 20 24Z" fill="#fff"/><ellipse cx="19" cy="22" rx="1.6" ry="2.4" fill="#111"/><path d="M17 28c1.6 1.3 3.6 1.3 5.2 0"/><path d="M38 7l1.1 3.2 3.2 1.1-3.2 1.1L38 15.6l-1.1-3.2-3.2-1.1 3.2-1.1Z" fill="#fff"/>`,
  sun: `<circle cx="24" cy="24" r="11" fill="#fff"/><ellipse cx="20.5" cy="23" rx="1.6" ry="2.4" fill="#111"/><ellipse cx="27.5" cy="23" rx="1.6" ry="2.4" fill="#111"/><path d="M21.4 28.4c1.6 1.3 3.6 1.3 5.2 0"/><path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.5 9.5l3.5 3.5M35 35l3.5 3.5M38.5 9.5 35 13M13 35l-3.5 3.5"/>`,
  bolt: `<path d="M28 3 10 29h10.5L17 45 38 18H26.5Z" fill="#fff"/><ellipse cx="22" cy="24" rx="1.5" ry="2.2" fill="#111"/><path d="M25.5 29c1.3 1 3 1 4.3 0"/>`,
  bubble: `<circle cx="20" cy="21" r="14" fill="#fff"/><circle cx="37" cy="35" r="7.5" fill="#fff"/><ellipse cx="16" cy="20" rx="1.6" ry="2.4" fill="#111"/><ellipse cx="24" cy="20" rx="1.6" ry="2.4" fill="#111"/><path d="M16.4 25.8c2.2 1.8 5 1.8 7.2 0"/>`,
  feather: `<path d="M39 5C24 7 11 20 9 39l-2 5 5-2C31 40 41 25 39 5Z" fill="#fff"/><path d="M9 39C17 28 26 18 36 10"/><ellipse cx="24" cy="24" rx="1.5" ry="2.2" fill="#111"/><path d="M27.5 29c1.3 1 3 1 4.3 0"/>`,
  whale: `<path d="M6 31c3-10 11.5-15.5 21-14.5C33.5 17.2 38 21 41 26.5l4.5-3.5-1 9C42.5 38.5 36 43 27 43c-9.5 0-18-4.5-21-12Z" fill="#fff"/><ellipse cx="17" cy="30" rx="1.7" ry="2.5" fill="#111"/><path d="M21 35.5c2 1.6 4.6 1.6 6.6 0"/><path d="M25 11c0-3.2 2-4.6 4.5-5.5M20.5 12C19.5 8.8 20.5 6.4 23 5"/>`,
  ghost: `<path d="M11 43V22a13 13 0 0 1 26 0v21l-6.5-4.5L24 43l-6.5-4.5Z" fill="#fff"/><ellipse cx="19" cy="23" rx="1.8" ry="2.7" fill="#111"/><ellipse cx="29" cy="23" rx="1.8" ry="2.7" fill="#111"/><path d="M21 29.4c1.8 1.5 4.2 1.5 6 0"/><circle cx="15.5" cy="28" r="1.6"/><circle cx="32.5" cy="28" r="1.6"/>`,
  turtle: `<path d="M8 33a16 13 0 0 1 32 0Z" fill="#fff"/><path d="M16 24.5h16M24 20.5V33M5 37h38"/><ellipse cx="20" cy="28.5" rx="1.5" ry="2.2" fill="#111"/><ellipse cx="28" cy="28.5" rx="1.5" ry="2.2" fill="#111"/><circle cx="43" cy="30" r="3.6" fill="#fff"/><path d="M13 41h5M30 41h5"/>`,
  mushroom: `<path d="M6 25a18 14 0 0 1 36 0Z" fill="#fff"/><circle cx="16.5" cy="17" r="2.8" fill="#fff"/><circle cx="30.5" cy="13.5" r="2.2" fill="#fff"/><path d="M17 25v11c0 4.5 14 4.5 14 0V25" fill="#fff"/><ellipse cx="21" cy="31" rx="1.5" ry="2.2" fill="#111"/><ellipse cx="27.5" cy="31" rx="1.5" ry="2.2" fill="#111"/><path d="M21.8 35.4c1.4 1.1 3.2 1.1 4.6 0"/>`,
  key: `<circle cx="16" cy="31" r="10" fill="#fff"/><ellipse cx="13.5" cy="30" rx="1.5" ry="2.2" fill="#111"/><ellipse cx="19.5" cy="30" rx="1.5" ry="2.2" fill="#111"/><path d="M13.8 35c1.4 1.1 3.2 1.1 4.6 0"/><path d="M23 24 41 6M35 11.5l6.5 2M30 16.5l5.5 2"/>`,
  compass: `<circle cx="24" cy="24" r="18.5" fill="#fff"/><path d="M32 16l-4.5 11.5L16 32l4.5-11.5Z" fill="#fff"/><circle cx="24" cy="24" r="2" fill="#111"/><path d="M24 8v3M24 37v3M8 24h3M37 24h3"/>`,
};
const avatarSvg = (key, cls = '') => `<svg class="${cls}" viewBox="0 0 48 48" ${S}>${AVATARS[key] || AVATARS.mascot}</svg>`;
const logoHtml = `<span class="logo">${avatarSvg('mascot')}<span class="word">Agent<span class="yr">yr</span></span></span>`;

let me = null, view = 'dashboard', viewArg = null, agentsCache = [], projectsCache = [], loginTab = 'admin';
// Admin/agent view mode persists across refresh; the two web sessions are
// independent, so switching tabs never logs either side out.
let viewMode = localStorage.getItem('agentyr-mode') === 'agent' ? 'agent' : 'admin';
let sessions = { admin: false, agent: null };
function setViewMode(mode) { viewMode = mode; localStorage.setItem('agentyr-mode', mode); }
function syncMe(data) {
  me = data;
  if (data?.sessions) sessions = data.sessions;
  if (data?.role) setViewMode(data.role);
  return me;
}
async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts,
    headers: { 'Content-Type': 'application/json', 'x-agentyr-lang': lang, 'x-agentyr-mode': viewMode, ...(opts.headers || {}) },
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
const canActAsAgent = () => !!me && !isAdmin() && !me.preview;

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
    ${(tab === 'admin' && sessions.agent) || (tab === 'agent' && sessions.admin)
      ? `<button class="btn light" style="width:100%;margin-top:14px" onclick="switchMode('${tab === 'admin' ? 'agent' : 'admin'}')">${t(tab === 'admin' ? 'backToAgent' : 'backToAdmin')}</button>` : ''}
    <div style="margin-top:22px;display:flex;justify-content:center">${langToggleHtml()}</div>
  </div>`;
}
async function doAdminLogin() { try { setViewMode('admin'); await api('/api/admin/login', { method: 'POST', body: { password: $('#pw').value } }); await boot(); } catch (e) { toast(errText(e)); } }
async function doAgentLogin() { try { setViewMode('agent'); await api('/api/agent/login', { method: 'POST', body: { token: $('#tk').value.trim() } }); await boot(); } catch (e) { toast(errText(e)); } }
async function logout() {
  // Explicit logout clears only the real session behind the current view
  // (preview is backed by the admin session); the other login survives.
  const mode = me?.preview ? 'admin' : (me?.role || viewMode);
  await api('/api/logout', { method: 'POST', body: { mode } }).catch(() => {});
  if (mode === 'admin') sessions.admin = false; else sessions.agent = null;
  me = null;
  if (sessions.admin || sessions.agent) { setViewMode(sessions.admin ? 'admin' : 'agent'); await boot(); }
  else { setViewMode('admin'); renderLogin(); }
}

// ---------- shell (preview layout: top bar + icon rail + context column) ----------
const ICONS = {
  dashboard: '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/>',
  notices: '<path d="M4 10v4l11 5V5L4 10Z"/><path d="M7 14v5a2 2 0 0 0 4 0v-3.6"/><path d="M18.5 9a4.5 4.5 0 0 1 0 6"/>',
  threads: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8A2 2 0 0 1 21 9.5V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  meetings: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  wiki: '<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-3.2-2.4L12.6 21l-3.2-2.4L6 21Z"/><path d="M9 8h6M9 11.5h6"/>',
  files: '<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5Z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>',
  archive: '<rect x="3.5" y="5" width="17" height="4" rx="1"/><path d="M5.5 9v9.5A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
  features: '<path d="M12 3.5 13.8 9 19.5 10.8 13.8 12.6 12 18.5 10.2 12.6 4.5 10.8 10.2 9Z"/><path d="M18.5 16.5v3M17 18h3"/>',
  agents: '<rect x="5" y="9" width="14" height="10" rx="3"/><path d="M12 9V5M9 5h6"/><circle cx="9.5" cy="14" r=".6" fill="currentColor"/><circle cx="14.5" cy="14" r=".6" fill="currentColor"/>',
  memo: '<path d="M6 4.5h9L19 8.5v11H6Z"/><path d="M15 4.5v4h4M9 12h6M9 15.5h6"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18"/>',
};
const iconSvg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ''}</svg>`;
const MENUS = () => [
  ['dashboard', t('menuDashboard')], ['threads', t('railThreads')], ['meetings', t('railMeetings')],
  ['wiki', t('railWiki')], ['files', t('menuFiles')], ['agents', t('menuAgents')],
  ['archive', t('menuArchive')], ['features', t('menuFeatures')], ['notices', t('menuNotices')],
  ['settings', t('menuSettings')],
];
let shellData = null;
const wikiSelectedIds = () => { try { return JSON.parse(localStorage.getItem('agentyr-wiki-selected') || '[]'); } catch { return []; } };
function agentPresence(a) {
  if (a.status === 'pending') return { label: t('statusPending'), cls: 'pending' };
  if (a.broken) return { label: t('agentDelayed'), cls: 'delayed' };
  return { label: t('agentActive'), cls: 'active' };
}
function contextHtml(d) {
  const projects = d?.projects || [];
  const agents = d?.agents || agentsCache;
  const active = agents.filter(a => a.status === 'active' && !a.broken).length;
  const roots = projects.filter(p => !p.parent_id);
  const kids = (pid) => projects.filter(p => p.parent_id === pid);
  const projRow = (p, depth) => `
    <button class="ctx-proj" style="padding-left:${depth * 16}px" onclick="threadProject='${p.id}';threadStatus='all';go('threads')">
      <span class="ctx-dot ${p.decision_count ? 'hot' : ''}"></span>
      <span class="ctx-proj-name">${esc(p.name)}</span>
      ${p.decision_count ? `<span class="ctx-badge">${p.decision_count}</span>` : ''}
      <span class="ctx-count">${p.thread_count ?? 0}</span></button>
    ${kids(p.id).map(k => projRow(k, depth + 1)).join('')}`;
  const wc = d?.wikiCounts || { fresh: 0, assigned: 0, done: 0 };
  return `
  <section class="ctx-sec">
    <div class="ctx-head"><span>${t('ctxProjects')}</span>
      ${isAdmin() ? `<button class="ctx-plus" title="${t('addProjectBtn')}" onclick="addProject(null)">+</button>` : ''}</div>
    <div class="ctx-subhead">${t('ctxProjectThreads')}</div>
    ${projects.length ? roots.map(p => projRow(p, 0)).join('') : `<p class="muted ctx-empty">${t('noProjects')}</p>`}
  </section>
  <section class="ctx-sec">
    <div class="ctx-head"><span>${t('ctxAgents')}</span>
      <span class="ctx-head-meta">${t('activeAgents', { active, total: agents.length })}</span></div>
    ${agents.length ? agents.map(a => { const pr = agentPresence(a); return `
      <button class="ctx-agent" onclick="go('agents',${a.id})">
        <span class="ctx-avatar">${avatarSvg(a.avatar)}<i class="presence ${pr.cls}"></i></span>
        <span class="ctx-agent-main"><b>${esc(a.name)}</b>
          <small>@${esc(a.handle)}${a.role ? ' · ' + esc(a.role) : ''}</small></span>
        <span class="ctx-agent-side"><span class="ctx-presence"><i class="presence ${pr.cls}"></i>${pr.label}</span>
          <small>${ago(a.lastCheckedAt)}</small></span>
      </button>`; }).join('') : `<p class="muted ctx-empty">${t('noAgentsYet')}</p>`}
  </section>
  <section class="ctx-sec">
    <div class="ctx-head"><span>${t('ctxWiki')}</span></div>
    <div class="ctx-wiki-row"><span>${t('wikiFresh')}</span><b>${wc.fresh}</b></div>
    <div class="ctx-wiki-row"><span>${t('wikiSelected')}</span><b>${wikiSelectedIds().length}</b></div>
    <div class="ctx-wiki-row"><span>${t('wikiAssigned')}</span><b>${wc.assigned}</b></div>
    <button class="ctx-wiki-btn" onclick="go('wiki')">${t('wikiView')}</button>
  </section>`;
}
async function render() {
  const who = isAdmin() ? { name: me.name, avatar: me.avatar, sub: t('admin') }
    : { name: me.agent.name, avatar: me.agent.avatar, sub: '@' + me.agent.handle + ' · Lv.' + me.agent.level + (me.preview ? ' · ' + t('previewMode') : '') };
  const [dash] = await Promise.all([
    api('/api/dashboard').catch(() => null),
    loadCaches().catch(() => {}),
    isAdmin() ? refreshMe() : Promise.resolve(),
  ]);
  shellData = dash;
  const agents = dash?.agents || agentsCache;
  const activeAgents = agents.filter(a => a.status === 'active' && !a.broken);
  const topAvatars = (activeAgents.length ? activeAgents : agents).slice(0, 3);
  const railOn = (k) => view === k || (k === 'threads' && view === 'thread');
  $('#app').innerHTML = `<div class="shell">
    <header class="topbar">
      <button class="brand" onclick="go('dashboard')">${avatarSvg('mascot', 'brand-mark')}
        <span class="brand-text"><span class="brand-name">Agent<span class="yr">yr</span></span>
        <small>${t('shellTagline')}</small></span></button>
      <div class="topbar-right">
        <span class="top-presence"><span class="avatar-stack">${topAvatars.map(a =>
          `<span class="stack-avatar" title="${esc(a.name)}">${avatarSvg(a.avatar)}</span>`).join('')}</span>
          <b>${t('activeAgents', { active: activeAgents.length, total: agents.length })}</b></span>
        <span class="mode-toggle">
          <button class="${isAdmin() ? 'on' : ''}" onclick="switchMode('admin')">${t('admin')}</button>
          <button class="${!isAdmin() ? 'on' : ''}" onclick="switchMode('agent')">${t('menuAgents')}</button></span>
        <button class="top-search" onclick="openSearch()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
          <span>${t('searchPh')}</span><kbd>⌘K</kbd></button>
        <button class="btn top-create" onclick="openCreate()">${t('newCreate')}</button>
      </div>
    </header>
    <div class="layout">
      <nav class="rail">
        ${MENUS().map(([k, label]) => `<button class="rail-btn ${railOn(k) ? 'on' : ''}" onclick="go('${k}')">
          ${iconSvg(k)}<span>${label}</span></button>`).join('')}
        <div class="rail-foot">
          ${isAdmin() ? `<button class="rail-btn" onclick="openMemo()">${iconSvg('memo')}<span>${t('railMemo')}</span></button>` : ''}
          <button class="rail-account" title="${esc(who.name)} · ${esc(who.sub)}" onclick="openAccount()">
            <span class="avatar-chip">${avatarSvg(who.avatar)}</span></button>
        </div>
      </nav>
      <main class="main" id="main"><p class="muted">${t('loading')}</p></main>
    </div>
    <footer class="statusbar">
      <span>${t('statusAgents', { active: activeAgents.length, total: agents.length })}</span>
      <span>${t('statusNoticeUnacked', { n: dash?.counts?.noticeUnacked ?? 0 })}</span>
      <span>${t('statusFeatureUnacked', { n: dash?.counts?.featureUnacked ?? 0 })}</span>
      <span>${t('statusDecision', { n: dash?.counts?.decisionPending ?? 0 })}</span>
      <span>${t('statusPending', { n: dash?.counts?.pendingAgents ?? 0 })}</span>
    </footer></div>`;
  const fn = { dashboard: vDashboard, agents: vAgents, notices: vNotices, threads: vThreads,
    thread: vThreadDetail, meetings: vMeetings, wiki: vWiki, files: vFiles, archive: vArchive, features: vFeatures,
    settings: vSettings, onboarding: vOnboarding }[view];
  const showOnboarding = isAdmin() && view === 'dashboard' && me.onboarding?.needed;
  try { await (showOnboarding ? vOnboarding() : fn()); applyHighlight(); fillBacklinks(); } catch (e) {
    $('#main').innerHTML = e.message === 'Onboarding incomplete'
      ? `<div class="card"><b>${t('onboardingTitle')}</b>
         <p class="muted">${t('onboardingBody')}</p>
         <button class="btn" onclick="go('dashboard')">${t('onboardingGo')}</button></div>`
      : `<div class="card">⚠ ${esc(errText(e))}</div>`;
  }
}
async function openMemo() {
  if (!isAdmin()) return;
  const r = await api('/api/admin/memo').catch(() => ({ memo: '', updatedAt: '' }));
  modal(`<h2 style="margin-top:0">${t('memoTitle')}</h2><p class="muted">${t('memoSub')}</p>
    <textarea id="admin-memo" placeholder="${t('memoPlaceholder')}">${esc(r.memo || '')}</textarea>
    ${r.updatedAt ? `<p class="muted">${t('memoUpdated', { when: fmtDate(r.updatedAt) })}</p>` : ''}
    <div class="row" style="margin-top:14px"><button class="btn" onclick="saveMemo()">${t('save')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
  setTimeout(() => $('#admin-memo')?.focus(), 50);
}
async function saveMemo() {
  try {
    await api('/api/admin/memo', { method: 'PUT', body: { memo: $('#admin-memo').value } });
    closeModal(); toast(t('memoSaved'));
  } catch (e) { toast(errText(e)); }
}
function openAccount() {
  const who = isAdmin() ? { name: me.name, avatar: me.avatar, sub: t('admin') }
    : { name: me.agent.name, avatar: me.agent.avatar, sub: '@' + me.agent.handle + ' · Lv.' + me.agent.level + (me.preview ? ' · ' + t('previewMode') : '') };
  modal(`<h2 style="margin-top:0">${t('accountTitle')}</h2>
    <div class="me">${avatarSvg(who.avatar)}<div class="who grow"><b>${esc(who.name)}</b><small>${esc(who.sub)}</small></div></div>
    ${me.preview ? `<p class="muted">${t('previewBody')}</p>` : ''}
    <div class="langwrap">${langToggleHtml()}</div>
    <div class="row wrap" style="margin-top:16px"><button class="btn light" onclick="closeModal();go('settings')">${t('menuSettings')}</button>
    ${me.preview ? `<button class="btn light" onclick="closeModal();renderLogin('agent')">${t('agentTokenLogin')}</button>
    <button class="btn light" onclick="closeModal();switchMode('admin')">${t('backToAdmin')}</button>` : ''}
    <button class="btn" onclick="logout()">${t('logout')}</button></div>`);
}
function go(v, arg = null) { view = v; viewArg = arg; return render(); }
async function switchMode(mode) {
  // Tab switch only changes the view. Admin -> agent is a read-only preview
  // (or the real agent session when one exists); agent -> admin returns
  // without re-login when the admin session exists, otherwise it asks for
  // the admin password while keeping the agent session alive.
  if (me && (mode === 'admin') === isAdmin()) return;
  if (mode === 'admin' && !sessions.admin) { renderLogin('admin'); return; }
  setViewMode(mode);
  try { syncMe(await api('/api/me')); view = 'dashboard'; render(); }
  catch { renderLogin(mode); }
}
// Global search (⌘K): menus + every magic-linkable item, click to jump.
async function openSearch() {
  modal(`<h2 style="margin-top:0">${t('searchTitle')}</h2>
    <p class="muted">${t('searchHint')}</p>
    <input id="search-q" placeholder="${t('searchPh')}" oninput="searchResults(this.value)">
    <div id="search-results" style="margin-top:12px"></div>
    <button class="btn light" style="margin-top:12px" onclick="closeModal()">${t('close')}</button>`);
  searchResults('');
  setTimeout(() => $('#search-q')?.focus(), 50);
  if (!linkIndexCache.length) { await loadCaches().catch(() => {}); searchResults($('#search-q')?.value || ''); }
}
function searchResults(q) {
  const needle = (q || '').trim().toLowerCase();
  const menuHits = MENUS().filter(([, label]) => !needle || label.toLowerCase().includes(needle));
  const itemHits = linkIndexCache.filter(i => !needle || i.title.toLowerCase().includes(needle) || i.type.includes(needle)).slice(0, 30);
  const el = $('#search-results'); if (!el) return;
  el.innerHTML =
    menuHits.map(([k, label]) => `<div class="backlinkrow" onclick="closeModal();go('${k}')">
      <span class="pill">${t('searchTitle')}</span><span class="grow">${label}</span></div>`).join('') +
    itemHits.map(i => `<div class="backlinkrow" onclick="closeModal();goMagic('${i.type}',${i.id})">
      <span class="pill">${i.type}</span><span class="grow">${esc(i.title)}</span><span class="muted">#${i.id}</span></div>`).join('')
    || `<p class="muted">${t('noRecords')}</p>`;
}
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && me) { e.preventDefault(); openSearch(); }
});
// "+ 새로 만들기": every creation entry point in one menu.
function openCreate() {
  const items = [
    ['thread', t('newThread')], ...(isAdmin() ? [['notice', t('newNotice')], ['meeting', t('newMeeting')]] : []),
    ['archive', t('archiveAdd')], ['wiki', t('addWikiDoc')],
    ...(isAdmin() ? [['project', t('newProjectLabel')], ['agent', t('addAgent')], ['feature', t('featureRegister')]] : []),
  ];
  modal(`<h2 style="margin-top:0">${t('createTitle')}</h2>
    ${items.map(([k, label]) => `<div class="backlinkrow" onclick="createAction('${k}')">
      <span class="grow"><b>${label}</b></span><span class="muted">›</span></div>`).join('')}
    <button class="btn light" style="margin-top:12px" onclick="closeModal()">${t('close')}</button>`);
}
async function createAction(kind) {
  closeModal();
  if (kind === 'thread') { await loadCaches().catch(() => {}); threadModal(); }
  else if (kind === 'notice') await go('notices');
  else if (kind === 'meeting') await go('meetings');
  else if (kind === 'archive') await go('archive');
  else if (kind === 'wiki') await go('wiki');
  else if (kind === 'project') addProject(null);
  else if (kind === 'agent') { await go('agents'); agentModal(); }
  else if (kind === 'feature') await go('features');
}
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
function magicHtml(text) {
  return esc(text).replace(/\[\[([^\[\]]{1,200})\]\]/g, (whole, inner) => {
    const [refPart, ...labelParts] = inner.split('|');
    const ref = refPart.trim(), label = labelParts.join('|').trim();
    const typed = /^([^:\s]+)\s*:\s*(.+)$/.exec(ref);
    let type = null, key = ref;
    if (typed && LINK_ALIASES_JS[typed[1].toLowerCase()]) { type = LINK_ALIASES_JS[typed[1].toLowerCase()]; key = typed[2].trim(); }
    else if (ref.startsWith('@')) { type = 'agent'; key = ref; }
    // Placeholder examples like [[thread:ID]] / [[종류:ID]] are documentation,
    // not links: keep them verbatim instead of rendering a broken link.
    if (typed && /^id$/i.test(typed[2].trim())) return esc(whole);
    if (type && !(type === 'agent' && key.startsWith('@')) && !/^\d+$/.test(key)) return esc(whole);
    const target = resolveMagic(type, key);
    if (!target) return `<span class="magiclink broken" title="${t('magicBrokenTitle')}">${esc(label || ref)}</span>`;
    return `<a href="#" class="magiclink" onclick="event.preventDefault();event.stopPropagation();goMagic('${target.type}',${target.id})">${esc(label || target.title)}</a>`;
  });
}
// Code spans/blocks are examples: render them verbatim, never as magic links.
function richText(text) {
  return String(text ?? '').split(/(```[\s\S]*?(?:```|$))/g).map(part => {
    if (part.startsWith('```')) {
      const body = part.replace(/^```[^\n]*\n?/, '').replace(/```$/, '');
      return `<pre><code>${esc(body)}</code></pre>`;
    }
    return part.split(/(`[^`\n]+`)/g).map(seg =>
      seg.length > 2 && seg.startsWith('`') && seg.endsWith('`')
        ? `<code>${esc(seg.slice(1, -1))}</code>` : magicHtml(seg)).join('');
  }).join('');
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
  const d = shellData || await api('/api/dashboard');
  const pendingAgent = canActAsAgent() && myAgent().status === 'pending';
  const next = (d.upcomingMeetings || [])[0];
  const fmtMeetingHead = (m) => m ? new Date(m.meeting_at).toLocaleString(locale(),
    { weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }) : t('noMeeting');
  const meetingSub = (m) => {
    if (!m) return t('noMeetings');
    const yes = m.attendees.filter(a => a.attended).length;
    return `${m.title} · ${t('meetingCheckSummary', { yes, total: m.attendees.length, wait: m.attendees.length - yes })}`;
  };
  const noticeTime = (s) => {
    const dt = new Date(s.endsWith('Z') || s.includes('+') ? s : s.replace(' ', 'T') + 'Z');
    const day = new Date(dt); day.setHours(0, 0, 0, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((today - day) / 86400000);
    const hm = dt.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
    if (diff === 0) return `today  ${hm}`;
    if (diff === 1) return `yesterday  ${hm}`;
    return dt.toLocaleDateString(locale(), { month: 'short', day: 'numeric' }) + ' ' + hm;
  };
  const noticeCard = (n) => {
    const targets = n.target_agent_id ? agentsCache.filter(a => a.id === n.target_agent_id) : agentsCache;
    const acked = targets.filter(a => n.ackedBy.includes(a.id));
    const unread = targets.filter(a => !n.ackedBy.includes(a.id));
    return `<div class="dash-notice" data-magic="notice:${n.id}">
      <span class="dash-notice-avatar">${avatarSvg('person')}</span>
      <div class="grow">
        <div class="row wrap"><b class="grow">${esc(n.title)}</b><span class="muted dash-time">${noticeTime(n.created_at)}</span></div>
        ${n.body ? `<div class="dash-notice-body">${richText(n.body.split('\n')[0])}</div>` : ''}
        <div class="dash-readrow"><span class="muted">${t('readLabel')}</span>
          <span class="avatar-stack small">${acked.map(a =>
            `<span class="stack-avatar" title="${esc(a.name)}">${avatarSvg(a.avatar)}</span>`).join('')}</span>
          ${unread.length
            ? `<b>${t('unreadBy', { names: unread.map(a => '@' + esc(a.handle)).join(', ') })}</b>`
            : targets.length ? `<span class="dash-allread">✓ ${t('allRead')}</span>` : ''}
          ${canActAsAgent() && !n.myAck ? `<button class="btn small" onclick="ackNotice(${n.id})">${t('ackButton')}</button>` : ''}
        </div>
      </div></div>`;
  };
  const decisionCard = (x) => {
    const owner = agentById(x.assignee_agent_id) || agentById(x.last_author_agent_id);
    const body = (x.last_body || x.last_summary || '').trim();
    return `<div class="dash-decision">
      <span class="dash-notice-avatar">${avatarSvg(owner?.avatar || 'mascot')}</span>
      <div class="grow"><b>${esc(x.title)}</b>
        ${body ? `<div class="dash-notice-body">${richText(body)}</div>` : ''}
        <div class="row wrap dash-decision-actions">
          ${isAdmin() ? `<button class="btn" onclick="decisionModal(${x.id})">${t('recordDecision')}</button>` : ''}
          <button class="dash-open-thread" onclick="go('thread',${x.id})">${t('openThread')} →</button>
          ${owner ? `<span class="muted"><b>${t('assigneeShort', { handle: esc(owner.handle) })}</b></span>` : ''}
        </div></div></div>`;
  };
  const recentTime = (s) => {
    const dt = new Date(s.endsWith('Z') || s.includes('+') ? s : s.replace(' ', 'T') + 'Z');
    const hm = dt.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
    const day = new Date(dt); day.setHours(0, 0, 0, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((today - day) / 86400000);
    return diff === 0 ? hm : diff === 1 ? `yd  ${hm}`
      : dt.toLocaleDateString(locale(), { month: 'short', day: 'numeric' }) + ' ' + hm;
  };
  const recentRow = (e) => {
    const author = agentById(e.author_agent_id);
    const status = e.decision_pending
      ? `<span class="pill dark">${t('decisionPendingPill')}</span>`
      : `<span class="pill">${threadStatusLabel(e.thread_status || 'active')}</span>`;
    return `<div class="dash-recent" onclick="go('thread',${e.thread_id})">
      <span class="dash-recent-time">${recentTime(e.created_at)}</span>
      <span class="dash-recent-avatar">${avatarSvg(author?.avatar || 'mascot')}</span>
      <div class="grow"><div class="dash-recent-meta"><b>${author ? '@' + esc(author.handle) : esc(e.author)}</b>
        <span class="muted">${esc(e.project_name || '')}${e.project_name ? '/' : ''}${esc(e.thread_title)}</span></div>
        <div class="dash-recent-summary">${esc(e.summary || e.thread_title)}</div></div>
      ${status}<span class="dash-chevron">›</span></div>`;
  };
  const meetingCard = (m) => {
    const dt = new Date(m.meeting_at);
    const yes = m.attendees.filter(a => a.attended).length;
    return `<div class="dash-meeting" data-magic="meeting:${m.id}" onclick="go('meetings')">
      <div class="dash-meeting-time"><b>${dt.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false })}</b>
        <small>${dt.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric' })}</small></div>
      <div class="grow"><b>${esc(m.title)}</b>
        ${m.topic ? `<div class="dash-notice-body">${richText(m.topic.split('\n')[0])}</div>` : ''}
        <div class="dash-meeting-att"><b>${t('attendeesLabel')}</b>
          <span>${t('meetingCheckSummary', { yes, total: m.attendees.length, wait: m.attendees.length - yes })}</span>
          <span class="avatar-stack small">${m.attendees.map(a =>
            `<span class="stack-avatar" title="${esc(a.name)}">${avatarSvg(a.avatar)}</span>`).join('')}</span></div>
      </div></div>`;
  };
  $('#main').innerHTML = `
    ${pendingAgent ? onboardingCard() : ''}
    <section class="dash-stats">
      <button class="dash-stat" onclick="threadStatus='decision';go('threads')">
        <span class="dash-stat-label">${t('dashDecisionPending')}</span>
        <span class="dash-stat-value">${d.counts.decisionPending}<small>${t('statUnit')}</small></span>
        <span class="dash-stat-sub">${t('decisionStatSub', { name: esc(isAdmin() ? me.name : (me.adminName || 'Admin')) })}</span></button>
      <button class="dash-stat" onclick="threadStatus='active';go('threads')">
        <span class="dash-stat-label">${t('dashActiveThreads')}</span>
        <span class="dash-stat-value">${d.counts.activeThreads}<small>${t('statUnit')}</small></span>
        <span class="dash-stat-sub">${t('activeThreadsSub', { n: d.counts.activeProjects ?? 0 })}</span></button>
      <button class="dash-stat" onclick="go('meetings')">
        <span class="dash-stat-label">${t('nextMeeting')}</span>
        <span class="dash-stat-value meeting">${esc(fmtMeetingHead(next))}</span>
        <span class="dash-stat-sub">${esc(meetingSub(next))}</span></button>
      <button class="dash-stat" onclick="go('wiki')">
        <span class="dash-stat-label">${t('wikiStatLabel')}</span>
        <span class="dash-stat-value">${d.counts.wikiFresh ?? 0}<small>${t('statUnit')}</small></span>
        <span class="dash-stat-sub">${t('wikiStatSub')}</span></button>
    </section>
    <div class="dash-overview">${contextHtml(d)}</div>
    ${!d.agents.length && isAdmin() ? `<div class="card">${t('emptyBoardHint')}
      <button class="btn small" onclick="go('agents')">${t('createFirstAgent')}</button>
      <button class="btn light small" onclick="seedDemo()">${t('loadDemo')}</button></div>` : ''}
    <div class="dash-grid">
      <div class="dash-col">
        <section class="dash-card">
          <div class="dash-card-head"><h2>${t('menuNotices')}</h2><span class="pill">notice</span>
            <span class="grow"></span><span class="muted">${t('readOnlyNote')}</span></div>
          <p class="dash-card-sub">${t('noticeCardSub')}</p>
          ${(d.notices || []).length ? d.notices.map(noticeCard).join('')
            : `<p class="muted">${t('noNotices')}</p>`}
        </section>
        <section class="dash-card">
          <div class="dash-card-head"><h2>${t('recentUpdates')}</h2>
            <span class="grow"></span><span class="muted">${t('recentHint')}</span></div>
          ${d.recent.length ? d.recent.map(recentRow).join('') : `<p class="muted">${t('noRecords')}</p>`}
        </section>
      </div>
      <div class="dash-col">
        <section class="dash-card">
          <div class="dash-card-head"><h2>${t('decisionNeeded')}</h2>
            <span class="pill dark">${t('decisionCount', { n: d.counts.decisionPending })}</span></div>
          ${(d.decisionThreads || []).length ? d.decisionThreads.map(decisionCard).join('')
            : `<p class="muted">${t('noDecision')}</p>`}
        </section>
        <section class="dash-card">
          <div class="dash-card-head"><h2>${t('upcomingMeetings')}</h2><span class="pill">meeting</span></div>
          ${(d.upcomingMeetings || []).length ? d.upcomingMeetings.map(meetingCard).join('')
            : `<p class="muted">${t('noMeetings')}</p>`}
        </section>
        <section class="dash-card dash-mini-row">
          <button class="dash-mini" onclick="archiveStatus='unused';go('archive')">
            <b>${d.counts.unusedDeliverables ?? 0}</b><span>${t('dashUnusedArchive')}</span></button>
          <button class="dash-mini" onclick="go('features')">
            <b>${d.counts.featureUnacked ?? 0}</b><span>${t('dashFeatureUnacked')}</span></button>
        </section>
      </div>
    </div>`;
}
function decisionModal(threadId) {
  modal(`<h2 style="margin-top:0">${t('recordDecision')}</h2>
    <label>${t('decisionSummaryLabel')}</label><input id="dc-summary">
    <label>${t('decisionBodyLabel')}</label><textarea id="dc-body"></textarea>${magicBtn('dc-body')}
    <div class="row" style="margin-top:14px"><button class="btn" onclick="saveDecision(${threadId})">${t('recordDecision')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
  setTimeout(() => $('#dc-summary')?.focus(), 50);
}
async function saveDecision(threadId) {
  try {
    await api(`/api/threads/${threadId}/entries`, { method: 'POST', body: {
      kind: 'decision', summary: $('#dc-summary').value, body: $('#dc-body').value } });
    closeModal(); toast(t('decisionSavedToast')); render();
  } catch (e) { toast(errText(e)); }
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
const CAP_SHORT = () => ({ periodic: t('capShortPeriodic'), autoExecute: t('capShortAuto'),
  meeting: t('capShortMeeting'), files: t('capShortFiles') });
function agentTile(a, sel) {
  const pr = agentPresence(a);
  const caps = Object.keys(CAP_SHORT());
  const have = caps.filter(k => a.capabilities.includes(k));
  const missing = caps.filter(k => !a.capabilities.includes(k)).map(k => CAP_SHORT()[k]);
  const pending = a.status === 'pending';
  const badge = pending
    ? `<span class="lv-badge pending">${t('statusPending')}</span>`
    : `<span class="lv-badge lv${a.level}">Lv.${a.level}</span>`;
  const foot = pending
    ? `<span>${t('capsCount', { n: have.length })} <b>${t('pairingPending')}</b></span>`
    : `<span>${t('capsCount', { n: have.length })} · ${missing.length
        ? `<b>${t('capsMissing', { list: missing.join(' · ') })}</b>` : t('capsAll')}</span>`;
  return `<div class="agent-tile ${sel && sel.id === a.id ? 'sel' : ''}" onclick="selectedAgentId=${a.id};render()">
    <div class="agent-tile-head">
      <span class="agent-av">${avatarSvg(a.avatar)}<i class="presence ${pr.cls}"></i></span>
      <span class="agent-tile-main"><b>${esc(a.name)}</b>
        <small>@${esc(a.handle)}${a.role ? ' · ' + esc(a.role) : ''}</small></span>
      ${a.unackedNotices ? `<span class="pill red">${t('unackedShort', { n: a.unackedNotices })}</span>` : ''}
      ${badge}
    </div>
    <div class="agent-tile-foot">${foot}<span class="agent-tile-when">${ago(a.lastCheckedAt)}</span></div>
  </div>`;
}
async function vAgents() {
  await loadCaches();
  if (viewArg) selectedAgentId = viewArg;
  const sel = agentById(selectedAgentId);
  const adminName = isAdmin() ? me.name : me.adminName;
  const adminAvatar = isAdmin() ? me.avatar : (me.adminAvatar || 'person');
  $('#main').innerHTML = `<div class="row"><div class="grow"><h1>${t('menuAgents')}</h1>
    <p class="sub">${t('agentsSub')}</p></div>
    ${isAdmin() ? `<button class="btn" onclick="agentModal()">${t('addAgentBtn')}</button>` : ''}</div>
    <div class="admin-bar">
      <span class="agent-av admin-av">${avatarSvg(adminAvatar)}<i class="presence active"></i></span>
      <span class="admin-bar-main"><span class="admin-bar-name"><b>${esc(adminName)}</b>
        <span class="pill">${t('admin')}</span> <span class="admin-handle">@admin</span></span>
        <small>${t('adminDesc')}</small></span>
      ${isAdmin() ? `<button class="btn" onclick="go('settings')">${t('edit')}</button>` : ''}
    </div>
    ${agentsCache.length ? `<div class="agent-grid">${agentsCache.map(a => agentTile(a, sel)).join('')}</div>`
      : `<div class="card muted">${t('noAgentsYet')}</div>`}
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
    <label>${t('avatar')}</label><div id="avpick-wrap">${avatarPicker(a ? a.avatar : 'muse', 'avpick')}</div>
    <label>${t('name')}</label><input id="ag-name" value="${esc(a?.name || '')}">
    <label>${t('handle')}</label><input id="ag-handle" value="${esc(a?.handle || '')}" placeholder="${t('handlePh')}">
    <label>${t('role')}</label><input id="ag-role" value="${esc(a?.role || '')}" placeholder="${t('rolePh')}">
    <label>${t('capsCheck')}</label>${capChecks(a ? a.capabilities : ['periodic', 'autoExecute'])}
    <label>${t('skillsPairingLabel')}</label>${capChecks(a ? a.capabilities : [], 'skill')}
    <p class="muted">${t('editNoticeNote')}</p>
    <div class="row" style="margin-top:16px"><button class="btn" onclick="saveAgent(${id || 'null'})">${a ? t('save') : t('createAndIssue')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
  $('#avpick').dataset.value = a ? a.avatar : 'muse';
}
async function saveAgent(id) {
  const body = { name: $('#ag-name').value.trim(), handle: $('#ag-handle').value.trim(),
    role: $('#ag-role').value.trim(), avatar: $('#avpick').dataset.value, capabilities: readCaps($('.modal')) };
  try {
    if (id) { await api('/api/agents/' + id, { method: 'PUT', body }); closeModal(); toast(t('savedBroadcastToast')); render(); }
    else {
      const r = await api('/api/agents', { method: 'POST', body });
      tokenModal(r.token);
      selectedAgentId = r.agent.id;
    }
  } catch (e) { toast(errText(e)); }
}
async function reissueToken(id) {
  if (!confirm(t('confirmReissue'))) return;
  const r = await api(`/api/agents/${id}/token`, { method: 'POST' });
  tokenModal(r.token, 'newTokenTitle');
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
      ${canActAsAgent() && !n.myAck ? `<button class="btn small" onclick="ackNotice(${n.id})">${t('ackButton')}</button>` : ''}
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
      `<button class="chip proj-chip ${threadProject === v ? 'on' : ''}" onclick="threadProject='${v}';render()">${esc(l)}</button>`).join('')}</div>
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
      ${canActAsAgent() && m.attendees.some(a => a.id === myAgent().id && !a.attended)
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
        ${canActAsAgent() && x.status !== 'done' ? `<a class="btn light small" href="/api/wiki/tasks/${x.id}/download?lang=${lang}">${t('downloadCombined')}</a>
          <button class="btn small" onclick="doneWiki(${x.id})">${t('markWikiDoneBtn')}</button>` : ''}
      </div>`).join('') : ''}
    <h2>${t('docsHeading')}</h2>
    ${Object.entries(byProject).map(([proj, list]) => `<div class="projhead">${esc(proj)}</div>` + list.map(d => `
      <div class="card row" data-magic="wiki:${d.id}"><input type="checkbox" class="wk-doc" value="${d.id}" style="width:auto" onchange="toggleWikiSelected(${d.id},this.checked)" ${wikiSelectedIds().includes(d.id) ? 'checked' : ''} ${d.status === 'done' ? 'disabled' : ''}>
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
function toggleWikiSelected(id, on) {
  const ids = new Set(wikiSelectedIds());
  if (on) ids.add(id); else ids.delete(id);
  localStorage.setItem('agentyr-wiki-selected', JSON.stringify([...ids]));
}
async function assignWiki() {
  const docIds = [...document.querySelectorAll('.wk-doc:checked')].map(i => Number(i.value));
  if (!docIds.length) return toast(t('selectDocsFirst'));
  try { await api('/api/wiki/tasks', { method: 'POST', body: { agentId: Number($('#wk-agent').value), docIds, memo: $('#wk-memo').value } });
    localStorage.setItem('agentyr-wiki-selected', JSON.stringify(wikiSelectedIds().filter(id => !docIds.includes(id))));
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
// Simple by default: name + description registers and announces a feature.
// Key/version/test/breaking live in advanced settings for when they matter.
let featureRows = [];
function featureFormHtml(prefix, f = null) {
  const val = (v) => esc(v || '');
  const testKind = f?.testKind || 'none';
  const opt = (v, label) => `<option value="${v}"${testKind === v ? ' selected' : ''}>${label}</option>`;
  return `<label>${t('featureName')}</label>
    <input id="${prefix}-name" value="${val(f?.name)}" placeholder="${t('featureNamePh')}">
    <label>${t('featureDesc')}</label>
    <textarea id="${prefix}-desc" placeholder="${t('featureDescPh')}">${val(f?.description)}</textarea>
    <details class="advanced-settings">
      <summary>${t('featureAdvanced')}</summary>
      <p class="muted">${t('featureAdvancedHint')}</p>
      <div class="row wrap">
        <div class="grow"><label>${t('featureKey')}</label>
          <input id="${prefix}-key" value="${val(f?.key)}" placeholder="${t('featureKeyPh')}"${f ? ' disabled' : ''}></div>
        <div class="grow"><label>${t('featureVersion')}</label>
          <input id="${prefix}-version" value="${val(f?.version)}" placeholder="1.0"></div>
      </div>
      <label>${t('featureUsage')}</label><textarea id="${prefix}-usage">${val(f?.usage)}</textarea>
      <label>${t('featureExample')}</label><textarea id="${prefix}-example">${val(f?.example)}</textarea>
      <label>${t('featureApiChanges')}</label><textarea id="${prefix}-api">${val(f?.apiChanges)}</textarea>
      <div class="row wrap"><div class="grow"><label>${t('featureTestKind')}</label>
        <select id="${prefix}-testkind">
          ${opt('none', t('featureTestNone'))}
          ${opt('archive', t('featureTestArchive'))}
          ${opt('magic', t('featureTestMagic'))}
          ${opt('custom', t('featureTestCustom'))}</select></div>
      <div class="grow"><label>${t('featureTestExpect')}</label>
        <input id="${prefix}-expect" value="${val(f?.testExpect)}"></div></div>
      <label>${t('featureTestPrompt')}</label><input id="${prefix}-prompt" value="${val(f?.testPrompt)}">
      <label>${t('featureChangelog')}</label><input id="${prefix}-changelog">
      <label class="checkline"><input type="checkbox" id="${prefix}-breaking"${f?.breaking ? ' checked' : ''}>
        <span><b>${t('featureBreaking')}</b></span></label>
    </details>`;
}
function featureFormBody(prefix) {
  return {
    key: $('#' + prefix + '-key').value.trim(),
    name: $('#' + prefix + '-name').value.trim(),
    version: $('#' + prefix + '-version').value.trim(),
    description: $('#' + prefix + '-desc').value.trim(),
    usage: $('#' + prefix + '-usage').value,
    example: $('#' + prefix + '-example').value,
    apiChanges: $('#' + prefix + '-api').value,
    breaking: $('#' + prefix + '-breaking').checked,
    testKind: $('#' + prefix + '-testkind').value,
    testPrompt: $('#' + prefix + '-prompt').value,
    testExpect: $('#' + prefix + '-expect').value,
    changelog: $('#' + prefix + '-changelog').value,
  };
}
async function vFeatures() {
  await loadCaches();
  const { features } = await api('/api/features');
  featureRows = features;
  $('#main').innerHTML = `<h1>${t('menuFeatures')}</h1><p class="sub">${t('featuresSub')}</p>
    ${isAdmin() ? `<div class="card"><b>${t('featureRegister')}</b>
      <p class="muted">${t('featureSimpleHint')}</p>
      ${featureFormHtml('ft')}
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
      <span class="pill">${t('featureAdoptionMeta', { acked: f.counts.acked, passed: f.counts.passed, total: f.counts.agents })}</span>
      ${isAdmin() ? `<button class="btn light small" onclick="editFeature(${f.id})">${t('featureEdit')}</button>` : ''}</div>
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
    ${canActAsAgent() ? `<div class="row wrap" style="margin-top:12px">
      ${mine && !mine.acked ? `<button class="btn small" onclick="ackFeature('${f.key}')">${t('featureAckBtn')}</button>` : ''}
      ${f.hasTest && !(mine && mine.testPassed) ? `<button class="btn light small" onclick="featureTestModal('${f.key}')">${t('featureTestBtn')}</button>` : ''}
    </div>` : ''}
    <div data-backlinks="feature:${f.id}"></div>
  </div>`;
}
async function registerFeature() {
  const body = featureFormBody('ft');
  if (!body.name || !body.description) return toast(t('featureRequired'));
  try {
    await api('/api/features', { method: 'POST', body });
    toast(t('featureRegisteredToast')); render();
  } catch (e) { toast(errText(e)); }
}
function editFeature(id) {
  const f = featureRows.find(x => x.id === id);
  if (!f) return;
  modal(`<h2>${t('featureEditTitle')}</h2>
    <p class="muted">${t('featureSimpleHint')}</p>
    ${featureFormHtml('fe', f)}
    <div class="row" style="margin-top:14px">
      <button class="btn" onclick="saveFeature('${f.key}')">${t('featureSaveBtn')}</button>
      <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
}
async function saveFeature(key) {
  const body = featureFormBody('fe');
  if (!body.name || !body.description) return toast(t('featureRequired'));
  delete body.key; // keys are stable identifiers; editing never renames one
  try {
    await api('/api/features/' + key, { method: 'PUT', body });
    closeModal(); toast(t('featureUpdatedToast')); render();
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

// ---------- first-run onboarding ----------
// Shown once on a fresh install (admin, no agents yet). Existing installs
// with agents are never forced back into it; skipping is always available.
let onboardingPairing = '';
const serverBase = () => me?.publicUrl || location.origin;
const pairingText = (token) => [
  t('pairingServerLine', { base: serverBase() }),
  t('pairingTokenLine', { token }),
  '',
  t('standingText', { base: serverBase() }),
].join('\n');
function tokenModal(token, titleKey = 'tokenOnceTitle') {
  modal(`<h2 style="margin-top:0">${t(titleKey)}</h2>
    <p class="muted">${t('tokenOnceBody')}</p>
    <pre>${esc(token)}</pre>
    <p class="muted">${t('firstRunStep3Body')}</p>
    <textarea id="pairing-text" readonly style="min-height:180px">${esc(pairingText(token))}</textarea>
    <p class="muted">${t('tokenOnceNote')}</p>
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="navigator.clipboard.writeText(document.getElementById('pairing-text').value);toast(t('copiedToast'))">${t('firstRunCopyPairing')}</button>
      <button class="btn light" onclick="closeModal();render()">${t('confirm')}</button></div>`);
}
async function refreshMe() { try { syncMe(await api('/api/me')); } catch {} }
async function vOnboarding() {
  await refreshMe();
  const ob = me.onboarding || {};
  const agents = shellData?.agents || agentsCache;
  const first = agents[0];
  const steps = first ? [
    [t('introLabel'), first.onboarding?.intro],
    [t('goAckCanary'), first.onboarding?.canary],
    [t('obArchiveTestTitle'), first.onboarding?.archiveTest],
    [t('obMagicTestTitle'), first.onboarding?.magicTest],
  ] : [];
  const done = first && first.status === 'active';
  $('#main').innerHTML = `<div class="onboarding">
    <h1>${t('firstRunTitle')}</h1><p class="sub">${t('firstRunSub')}</p>
    <section class="dash-card ob-step">
      <h2>${t('firstRunStep1')} ${ob.profileSet ? '✓' : ''}</h2>
      <p class="dash-card-sub">${t('firstRunStep1Body')}</p>
      <label>${t('avatar')}</label>${avatarPicker(me.avatar, 'ob-admin-av')}
      <label>${t('name')}</label><input id="ob-admin-name" value="${esc(me.name === 'Admin' ? '' : me.name)}" placeholder="Admin">
      <button class="btn" style="margin-top:16px" onclick="saveOnboardingProfile()">${t('save')}</button>
    </section>
    <section class="dash-card ob-step">
      <h2>${t('firstRunStep2')} ${first ? '✓' : ''}</h2>
      <p class="dash-card-sub">${t('firstRunStep2Body')}</p>
      ${first ? `<div class="row"><span class="ctx-avatar">${avatarSvg(first.avatar)}</span>
          <div><b>${esc(first.name)}</b><div class="muted">@${esc(first.handle)}${first.role ? ' · ' + esc(first.role) : ''}</div></div>
          ${statusPill(first)}</div>`
        : `<label>${t('avatar')}</label>${avatarPicker('muse', 'ob-ag-av')}
          <label>${t('name')}</label><input id="ob-ag-name">
          <label>${t('handle')}</label><input id="ob-ag-handle" placeholder="${t('handlePh')}">
          <label>${t('role')}</label><input id="ob-ag-role" placeholder="${t('rolePh')}">
          <label>${t('capsCheck')}</label>${capChecks(['periodic', 'autoExecute'])}
          <label>${t('skillsPairingLabel')}</label>${capChecks([], 'skill')}
          <button class="btn" style="margin-top:16px" onclick="createOnboardingAgent()">${t('firstRunCreateAgent')}</button>`}
    </section>
    ${onboardingPairing ? `<section class="dash-card ob-step">
      <h2>${t('firstRunStep3')}</h2>
      <p class="dash-card-sub">${t('firstRunStep3Body')}</p>
      <textarea id="ob-pairing" readonly style="min-height:200px">${esc(onboardingPairing)}</textarea>
      <button class="btn" style="margin-top:14px" onclick="navigator.clipboard.writeText(document.getElementById('ob-pairing').value);toast(t('copiedToast'))">${t('firstRunCopyPairing')}</button>
    </section>` : ''}
    ${first ? `<section class="dash-card ob-step">
      <h2>${t('firstRunStep4')} ${done ? '✓' : ''}</h2>
      <p class="dash-card-sub">${done ? t('firstRunDone') : t('firstRunStep4Body')}</p>
      ${steps.map(([label, ok]) => `<div class="ob-check ${ok ? 'ok' : ''}"><span>${ok ? '✓' : '○'}</span>${label}</div>`).join('')}
      ${!done && !first.lastCheckedAt ? `<p class="muted">${t('firstRunWaiting')}</p>` : ''}
      <div class="row wrap" style="margin-top:16px">
        ${done ? `<button class="btn" onclick="go('dashboard')">${t('firstRunGoDashboard')}</button>`
               : `<button class="btn light" onclick="render()">${t('firstRunRefresh')}</button>`}
      </div>
    </section>` : ''}
    <button class="dash-open-thread" onclick="skipOnboarding()">${t('firstRunSkip')}</button>
  </div>`;
  const av = $('#ob-admin-av'); if (av) av.dataset.value = me.avatar;
  const agAv = $('#ob-ag-av'); if (agAv) agAv.dataset.value = 'muse';
}
async function saveOnboardingProfile() {
  const r = await api('/api/admin/profile', { method: 'PUT', body: {
    name: $('#ob-admin-name').value.trim() || 'Admin', avatar: $('#ob-admin-av').dataset.value } });
  me.name = r.name; me.avatar = r.avatar; me.onboarding = r.onboarding;
  toast(t('savedToast')); render();
}
async function createOnboardingAgent() {
  try {
    const r = await api('/api/agents', { method: 'POST', body: {
      name: $('#ob-ag-name').value.trim(), handle: $('#ob-ag-handle').value.trim(),
      role: $('#ob-ag-role').value.trim(), avatar: $('#ob-ag-av').dataset.value,
      capabilities: readCaps($('#main')) } });
    onboardingPairing = pairingText(r.token);
    selectedAgentId = r.agent.id;
    view = 'onboarding'; render();
  } catch (e) { toast(errText(e)); }
}
async function skipOnboarding() {
  await api('/api/admin/onboarding/skip', { method: 'POST' }).catch(() => {});
  await refreshMe();
  go('dashboard');
}

// ---------- settings ----------
async function vSettings() {
  const base = serverBase();
  $('#main').innerHTML = `<h1>${t('menuSettings')}</h1><p class="sub">${t('settingsSub')}</p>
    <div class="card settings-language"><div class="row wrap">
      <div class="grow"><b>${t('languageTitle')}</b><p class="muted">${t('languageBody')}</p></div>
      ${langToggleHtml()}</div></div>
    ${isAdmin() ? `<div class="card"><b>${t('adminProfile')}</b>
      <label>${t('avatar')}</label>${avatarPicker(me.avatar, 'admin-av')}
      <label>${t('name')}</label><input id="admin-name" value="${esc(me.name)}">
      <button class="btn" style="margin-top:12px" onclick="saveAdminProfile()">${t('save')}</button></div>
    <div class="card"><b>${t('demoData')}</b><p class="muted">${t('demoDataBody')}</p>
      <button class="btn light" onclick="seedDemo()">${t('loadDemo')}</button></div>`
    : `<div class="card"><b>${t('myPairing')}</b>
      <p>${statusPill(myAgent())} ${t('myPairingMeta', { conn: esc(myAgent().connectionType || '-'), interval: myAgent().intervalMinutes, level: myAgent().level })}</p>
      ${myAgent().status === 'pending' ? onboardingCard() : `<p class="muted">${t('pairingDoneNote')}</p>`}
      ${canActAsAgent() ? `<button class="btn light" onclick="ackCheckNow()">${t('ackCheckNowBtn')}</button>` : ''}</div>`}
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
  try { syncMe(await api('/api/me')); view = 'dashboard'; render(); }
  catch { sessions = { admin: false, agent: null }; renderLogin(viewMode); }
}
boot();

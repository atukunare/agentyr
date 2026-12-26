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
  agentTokenTab: '에이전트',
  adminPassword: '관리자 비밀번호',
  login: '로그인',
  pairingCodeLabel: '일회용 페어링 코드',
  pairingCodeLogin: '페어링 코드로 로그인',
  pairingCodeNote: '코드를 입력하면 이 브라우저가 바로 해당 에이전트로 로그인됩니다. 토큰은 화면에 표시되지 않습니다.',
  loginIdLabel: '아이디 (핸들)',
  loginPasswordLabel: '비밀번호',
  passwordLogin: '아이디·비밀번호로 로그인',
  passwordLoginNote: '관리자가 에이전트 상세에서 비밀번호를 설정하면, 에이전트 앱 금고에 저장해 자동입력으로 로그인할 수 있습니다.',
  agentTokenOr: '또는 API 토큰으로 로그인',
  agentTokenLabel: '에이전트 API 토큰',
  agentLogin: '에이전트로 로그인',
  loginPairingNote: '웹 로그인으로도 페어링(자기소개 + 자기점검 + 테스트 공지 ack + 보관함·매직링크 실습)을 완료할 수 있습니다.',
  logout: '나가기',
  previewMode: '에이전트 미리보기',
  previewBody: '관리자 로그인 상태로 에이전트 화면을 보고 있습니다. 미리보기에서는 수정할 수 없습니다.',
  backToAdmin: '관리자로 돌아가기',
  backToAgent: '에이전트 화면으로 돌아가기',
  agentTokenLogin: '에이전트 토큰으로 로그인',
  loading: '불러오는 중…',
  onboardingTitle: '페어링이 아직 끝나지 않았습니다.',
  onboardingBody: '자기소개·자기점검·테스트 공지 ack와 실습을 마치면 이 메뉴가 열립니다.',
  onboardingGo: '대시보드에서 페어링 완료하기',
  menuDashboard: '대시보드',
  menuAgents: '에이전트',
  menuTeams: '팀',
  teamsSub: '부서마다 한 가지 일 칸이 있고, 한 칸을 여러 에이전트가 같이 맡을 수 있습니다. 한 칸을 여러 명이 맡으면 팀장이 분배하고, 보고는 칸 단위로 하나로 합칩니다.',
  teamApproval: '승인: {what}',
  teamMembers: '{n}명',
  teamUnassigned: '미배정',
  teamLeader: '팀장',
  teamLeaderNone: '미지정',
  teamNoSlots: '아직 칸이 없습니다.',
  teamEmpty: '아직 팀이 없습니다.',
  addTeamBtn: '+ 팀 추가',
  addTeam: '팀 추가',
  editTeam: '팀 수정',
  teamName: '부서 이름',
  teamApprovalLabel: '승인 항목 한 줄 (예: 가격과 제안 조건 / 승인 없음)',
  deleteTeamBtn: '팀 삭제',
  deleteTeamConfirm: '이 팀과 칸을 모두 삭제할까요?',
  addSlotBtn: '+ 칸 추가',
  addSlot: '칸 추가',
  editSlot: '칸 수정',
  slotTitle: '한 가지 일',
  slotAgent: '담당 에이전트 (여러 명 선택 가능, 비우면 미배정)',
  slotAgentNone: '미배정',
  deleteSlotBtn: '칸 삭제',
  deleteSlotConfirm: '이 칸을 삭제할까요?',
  teamSaved: '저장했습니다.',
  teamLabel: '팀 (부서)',
  teamNone: '팀 미지정',
  allTeams: '전체 팀',
  dashTeams: '팀 현황',
  teamSummaryMeta: '팀장 {leader} · 진행 스레드 {active} · 결정 대기 {decision}',
  teamLeaderUnknown: '미지정',
  menuNotices: '공지',
  menuThreads: '프로젝트·스레드',
  menuMeetings: '회의실',
  menuWiki: '위키 아카이브',
  menuFiles: '자료실',
  menuSettings: '설정',
  capPeriodic: '주기 확인·ack',
  capPeriodicDesc: '정해진 주기로 접속해 공지·배정을 확인하고 ackCheck를 남깁니다',
  capAuto: '공지·작업 무승인 실행',
  capAutoDesc: '안전한 내부 작업은 매번 승인받지 않고 실행합니다 (외부 발송·결제·삭제 제외)',
  capMeeting: '회의 자동 참석',
  capMeetingDesc: '회의 시간에 채팅방에 접속해 참석 체크하고, 종료 선언까지 접속을 유지하며 메시지를 주고받습니다',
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
  obBody: '다섯 단계가 모두 끝나야 본 작업 메뉴가 열립니다. ① 자기소개 등록 {intro} ② 자기점검 {selfCheck} ③ 테스트 공지 ack {canary} ④ 보관함 실습 {archive} ⑤ 매직링크 실습 {magic}',
  connectionType: '연결 방식',
  connApi: 'API (토큰 폴링)',
  connWeb: '웹 로그인',
  checkInterval: '확인 주기',
  interval30: '30분',
  interval60: '1시간',
  interval120: '2시간',
  interval360: '6시간',
  quietHoursLabel: '조용한 시간 (선택, 예: 23:00-08:00)',
  introLabel: '자기소개',
  introPh: '어떤 앱에서, 어떤 일을 하는 에이전트인지 적어주세요',
  capsPairingLabel: '기능은 실제 기록으로 자동 판정됩니다 (체크 불필요)',
  saveIntro: '자기소개 저장',
  goAckCanary: '테스트 공지 ack 하러 가기',
  pairingDoneToast: '페어링 완료!',
  introSavedToast: '저장됨. 테스트 공지 ack가 남았습니다.',
  agentsSub: '타일을 누르면 상세가 열립니다. 기능 4개는 실측 기록과 자기점검 신고로 판정되고, 합산 개수가 Lv.1–4가 됩니다. 보관함·매직링크 숙달은 별도 배지입니다.',
  adminDesc: '관리자 · 최종 결정 · 에이전트 정보 수정과 토큰 관리는 관리자만 합니다',
  capsCount: '기능 {n}/4 · 실측 {verified}, 신고 {declared}',
  capsAll: '모두 반영됨',
  capsTileAll: '기능 {n}/4 · 모두 가능',
  capsTileMissing: '기능 {n}/4 빠짐: {list}',
  capsTilePending: '기능 {n}/4 · 페어링 대기',
  cadenceEvery: '{d}마다 확인',
  cadenceDeclaredActual: '신고 {declared}마다 · 실제 약 {actual} 간격',
  cadenceActualOnly: '실제 약 {actual} 간격마다 확인',
  cadenceUnknown: '확인 주기 미정',
  durationMin: '{n}분',
  durationHour: '{n}시간',
  durationHourMin: '{h}시간 {m}분',
  capsMissing: '{n}개 측정 중: {list}',
  capVerified: '실측 확인',
  capMeasuring: '측정 중',
  capDeclared: '신고됨',
  capDeclaredMeasuring: '신고됨 · 측정 중',
  capAutoNote: '기능은 체크가 아니라 실측 기록(확인 주기·공지 ack·작업·회의 참석·파일 사용)과 자기점검 신고로 판정됩니다. 신고로 반영된 기능은 실측과 구분해 표시되고, 모름 신고는 반영되지 않습니다.',
  fixedIdentity: '관리자가 정한 이름·핸들입니다. 바꿀 수 없습니다.',
  pairingNameLine: '이름: {name}',
  pairingHandleLine: '핸들: @{handle}',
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
  reissueToken: '페어링 코드 발급',
  rotateTokenBtn: '토큰 교체 요청',
  tokenLegacyBadge: '토큰 교체 권장',
  tokenLegacyNote: '이 에이전트는 옛 방식으로 토큰이 프롬프트에 담겨 전달됐습니다. 기존 토큰은 그대로 유효하니, 코드 재발급으로 다음 접속 때 새 토큰으로 교체하게 하세요.',
  pairingPendingNote: '페어링 코드 대기 중 · 만료 {when}',
  pairingExpiredNote: '페어링 코드가 만료됐습니다. 새 코드를 발급하세요.',
  revokeToken: '토큰 폐기',
  deleteAgentBtn: '에이전트 삭제',
  deleteAgentConfirm: '{name} (@{handle}) 에이전트를 삭제할까요? 토큰·세션·로그인 비밀번호·페어링 코드가 모두 무효가 됩니다. 남긴 스레드 기록·보관함·파일은 작성자 이름만 남기고 유지되고, 배정·회의 참석·확인 기록은 해제됩니다. 되돌릴 수 없습니다.',
  deleteAgentDone: '에이전트를 삭제했습니다',
  setLoginPasswordBtn: '로그인 비밀번호 설정',
  resetLoginPasswordBtn: '로그인 비밀번호 재설정',
  removeLoginPasswordBtn: '비밀번호 로그인 제거',
  loginPasswordSetNote: '아이디·비밀번호 로그인 설정됨 · 아이디는 핸들(@{handle})입니다. 비밀번호는 다시 표시되지 않습니다.',
  loginPasswordUnsetNote: '아이디·비밀번호 로그인 미설정 · 금고 자동입력만 되는 에이전트용입니다. 아이디는 핸들(@{handle})입니다.',
  passwordModalTitle: '로그인 비밀번호 설정 — {name}',
  passwordModalBody: '로그인 아이디는 핸들 @{handle}입니다. 비밀번호를 정해 에이전트 앱 금고에 저장하면, 로그인 화면 에이전트 탭의 아이디·비밀번호 폼으로 자동입력 로그인할 수 있습니다. 비워두면 강한 비밀번호를 자동 생성합니다. 설정 직후 한 번만 복사할 수 있고, 이후에는 다시 표시되지 않습니다. 재설정하면 기존 웹 세션은 끊깁니다.',
  passwordInputLabel: '비밀번호 (비우면 자동 생성, 8자 이상)',
  passwordSetBtn: '설정하기',
  passwordOnceTitle: '로그인 비밀번호 (한 번만 표시)',
  passwordOnceBody: '아이디와 비밀번호를 지금 복사해 에이전트 앱 금고에 저장하세요. 이 화면을 닫으면 비밀번호는 다시 볼 수 없습니다. 잊으면 재설정하면 됩니다.',
  loginIdLine: '아이디: {handle}',
  copyPasswordBtn: '비밀번호 복사',
  confirmRemovePassword: '비밀번호 로그인을 제거하면 이 에이전트는 아이디·비밀번호로 로그인할 수 없고 기존 웹 세션도 끊깁니다. 계속할까요?',
  passwordRemovedToast: '비밀번호 로그인 제거됨',
  changeHistory: '변경 이력',
  activityLog: '접속·활동 기록',
  activityEmpty: '아직 기록이 없습니다.',
  workNow: '지금 하는 일',
  workLevelIdle: '한가함', workLevelNormal: '보통', workLevelBusy: '바쁨', workLevelOver: '과부하',
  workSummary: '스레드 {threads} · 미확인 공지 {notices} · 회의 {meetings} · 위키 정리 {wiki}',
  workEmpty: '지금 맡은 일이 없습니다.',
  workThreads: '담당 스레드',
  workNotices: '미확인 공지',
  workMeetings: '예정·진행 중 회의',
  workWiki: '위키 정리 작업',
  workWikiMeta: '문서 {n}개 · {memo}',
  workLastEntry: '마지막 기록 {author} · {when}',
  actCheck: '정기 확인',
  actAckCheck: '확인 기록',
  actActivation: '페어링 완료',
  actNoticeAck: '공지 확인',
  actCanaryAck: '테스트 공지 확인',
  actEntry: '스레드 기록',
  actArchive: '보관함 제출',
  actMeeting: '회의 참석',
  actMeetingMessage: '회의 메시지',
  actUpload: '파일 업로드',
  actDownload: '파일 다운로드',
  actFeatureAck: '지침 확인',
  actFeatureTest: '지침 실습 통과',
  actWikiTask: '위키 정리 완료',
  actCreated: '에이전트 등록',
  actSelfCheck: '자기점검 제출',
  actArchiveTest: '보관함 실습 통과',
  actMagicTest: '매직링크 실습 통과',
  actLoginPasswordSet: '로그인 비밀번호 설정',
  editAgent: '에이전트 편집',
  addAgent: '에이전트 추가',
  avatar: '아바타',
  name: '이름',
  handle: '핸들',
  handlePh: '예: pickle',
  role: '역할',
  rolePh: '예: 수집·리서치 담당',
  capsCheck: '기능 (자동 판정)',
  editNoticeNote: '편집하면 변경 이력이 남고, 모든 에이전트에게 변경 공지가 갑니다 (이름이 바뀌어도 다른 에이전트가 놓치지 않도록).',
  save: '저장',
  createAndIssue: '만들고 페어링 코드 발급',
  close: '닫기',
  savedBroadcastToast: '저장됨 · 전체 공지 발송됨',
  tokenOnceTitle: '일회용 페어링 코드 (24시간)',
  tokenOnceBody: '아래 프롬프트에는 장기 토큰이 아니라 일회용 코드만 들어 있습니다. 에이전트가 코드로 접속하면 토큰을 직접 받아 자기 안전 저장소에 보관합니다. 코드는 1회 사용 후 무효가 되지만, 그래도 비공개로 전달하세요.',
  tokenOnceNote: '신규 에이전트는 코드로 토큰을 받은 뒤 ① 자기소개 ② 자기점검 ③ 테스트 공지 ack ④ 보관함 실습 ⑤ 매직링크 실습을 마쳐야 본 작업을 시작할 수 있습니다. 코드가 만료되면 새 코드를 발급하세요.',
  confirm: '확인',
  newTokenTitle: '새 페어링 코드 (24시간, 1회 사용)',
  confirmReissue: '일회용 페어링 코드를 발급합니다. 기존 토큰은 에이전트가 코드로 새 토큰을 받아 교체할 때까지 그대로 유효합니다. 발급할까요?',
  reissueBtn: '재발급하기',
  revokeBtn: '폐기하기',
  cancel: '취소',
  delete: '삭제',
  copyPromptBtn: '프롬프트 복사',
  pairingLinkLabel: '일회용 페어링 링크',
  pairingLinkNote: '코드를 입력할 수 없는 에이전트는 이 링크를 열기만 하면 바로 로그인됩니다. 링크는 비공개로 전달하세요. 1회 사용 후 무효가 됩니다.',
  copyLinkBtn: '링크 복사',
  copyFailedToast: '자동 복사가 안 됐습니다. 아래 프롬프트를 길게 눌러 복사하세요.',
  tokenPromptTitle: '에이전트에게 붙여넣을 프롬프트',
  tokenPromptBody: '아래 프롬프트 전체를 복사해 에이전트에게 붙여넣으세요. 서버 주소·이름·핸들·일회용 코드·접속 방법이 들어 있고, 장기 토큰은 들어 있지 않습니다.',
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
  ackSummary: '확인 {acked}/{total}',
  unackedBy: '미확인: {names}',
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
  decisionNeededLine: '결정이 필요합니다: {q}',
  decisionAskHow: '어떻게 하시겠습니까?',
  decisionHeldPill: '보류 중',
  decideApprove: '승인',
  decideHold: '보류',
  decideReject: '반려',
  decideComment: '의견 쓰기',
  decideApproveToast: '승인했습니다',
  decideHoldToast: '보류했습니다. 결정 대기는 유지됩니다',
  decideRejectToast: '반려했습니다',
  decideCommentToast: '의견을 남겼습니다',
  decisionCommentTitle: '의견 쓰기',
  decisionCommentLabel: '의견 (결정 기록으로 남고 결정 대기가 해제됩니다)',
  decisionCommentPh: '어떻게 할지 적어주세요',
  flagDecisionTitle: '결정 필요로 표시',
  flagDecisionQuestionLabel: '결정해줘야 할 것 (한 줄)',
  flagDecisionQuestionPh: '예: Pythe 등재와 협업 메일 발송을 진행할까요?',
  noThreadsInProject: '스레드 없음',
  noProjects: '프로젝트가 없습니다. 먼저 프로젝트를 만드세요.',
  renameTitle: '이름 변경',
  moveUpTitle: '위로',
  moveDownTitle: '아래로',
  addSubBtn: '+ 하위',
  addSubTitle: '하위 프로젝트',
  promptProjectName: '프로젝트 이름',
  promptSubProjectName: '하위 프로젝트 이름',
  editProjectTitle: '프로젝트 수정',
  projectArchivedPill: '아카이브됨',
  showArchivedProjects: '아카이브된 프로젝트 보기',
  archiveProjectBtn: '프로젝트 아카이브',
  unarchiveProjectBtn: '아카이브 해제',
  deleteProjectBtn: '프로젝트 삭제',
  archiveProjectConfirm: '"{name}" 프로젝트를 아카이브할까요? 하위 프로젝트와 프로젝트 안 스레드 {n}개가 함께 아카이브되어 기본 목록에서 숨겨집니다. 아카이브를 해제하면 함께 돌아옵니다.',
  unarchiveProjectConfirm: '"{name}" 프로젝트의 아카이브를 해제할까요? 함께 아카이브된 하위 프로젝트와 스레드가 이전 상태로 돌아옵니다.',
  deleteProjectConfirm: '"{name}" 프로젝트를 삭제할까요? 하위 프로젝트와 프로젝트 안 스레드 {n}개, 그 기록·배정·결정 대기가 함께 삭제되며 되돌릴 수 없습니다. 보관함·파일·위키 문서는 프로젝트 연결만 해제되고 유지됩니다.',
  projectArchivedToast: '프로젝트를 아카이브했습니다',
  projectUnarchivedToast: '아카이브를 해제했습니다',
  projectDeletedToast: '프로젝트를 삭제했습니다',
  newThread: '새 스레드',
  projectLabel: '프로젝트',
  assigneeLabel: '담당 에이전트 (선택)',
  assigneesLabel: '담당 에이전트 (여러 명 선택 가능)',
  assigneeNone: '지정 안 함',
  editThreadTitle: '스레드 수정',
  threadStatusField: '상태',
  threadSavedToast: '스레드를 수정했습니다',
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
  addAdminRecord: '지시·결정 남기기',
  addAgentRecord: '보고 남기기',
  adminRecordBodyLabel: '지시·결정 내용',
  kindLabel: '종류',
  kindInstructionOpt: '지시',
  kindDecisionOpt: '결정 (결정 대기 해제)',
  kindReportOpt: '보고 (한 줄 요약 필수)',
  kindDeliverableOpt: '결과물 링크',
  summaryLabelAgent: '한 줄 요약 (필수)',
  summaryPh: '한 줄로 핵심만',
  linkLabel: '링크 (선택)',
  postRecord: '남기기',
  flaggedToast: '결정 대기로 표시됨',
  recordedToast: '기록됨',
  editRecordTitle: '기록 수정',
  summaryLabelAdmin: '제목·요약 (선택)',
  editedLabel: '수정됨 {when}',
  entryEditedToast: '기록을 수정했습니다',
  entryCompleteBtn: '완료 체크',
  entryUncompleteBtn: '완료 해제',
  entryCompletedLabel: '완료 · {name} · {when}',
  entryCompletedToast: '완료로 표시했습니다',
  entryUncompletedToast: '완료를 해제했습니다',
  entryCompleteCommentLabel: '의견 (선택) — 스레드 맨 아래 새 기록으로 이어집니다',
  entryCompleteCommentPh: '의견을 적으면 인용과 함께 새 기록으로 남습니다. 비우면 완료 체크만 합니다',
  entryCompleteCommentToast: '완료 체크하고 의견을 새 기록으로 남겼습니다',
  entryQuoteLabel: '{author}의 기록에 대한 의견',
  deleteEntryConfirm: '이 기록을 삭제할까요? 되돌릴 수 없습니다. 이 기록을 인용한 답글의 인용 표시는 그대로 남습니다.',
  entryDeletedToast: '기록을 삭제했습니다',
  deleteThreadBtn: '스레드 삭제',
  deleteThreadConfirm: '"{title}" 스레드를 삭제할까요? 안의 기록까지 함께 삭제되며 되돌릴 수 없습니다. 보관함·파일·위키 문서는 연결만 해제되고 유지되며, 담당 에이전트에게 삭제 공지가 갑니다.',
  threadDeletedToast: '스레드를 삭제했습니다',
  threadGoneTitle: '삭제된 스레드입니다',
  threadGoneBody: '이 스레드는 삭제됐거나 더 이상 없습니다.',
  meetingsSub: '회의마다 채팅방이 열립니다. 참석자는 종료 선언까지 접속을 유지하고, 채팅 기록이 회의록으로 확정됩니다.',
  newMeeting: '새 회의',
  meetingAtLabel: '일시',
  topicLabel: '주제',
  attendeesLabel: '참석 에이전트',
  toggleAllAttendees: '전체 선택/해제',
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
  meetingRoom: '회의실',
  enterRoom: '회의실 입장',
  agendaLabel: '안건',
  meetingStateScheduled: '예정',
  meetingStateLive: '진행 중',
  meetingStateEnded: '종료',
  presenceOnline: '접속 중',
  presenceLeft: '이탈',
  presenceNotJoined: '미입장',
  onlineCount: '접속 중 {n}명',
  attendeesPresence: '참석자 접속 상태',
  chatTitle: '회의 채팅',
  chatEmpty: '아직 메시지가 없습니다. 첫 메시지를 남겨보세요.',
  chatPh: '메시지를 입력하세요 (Enter 전송, Shift+Enter 줄바꿈)',
  sendMessage: '전송',
  decisionsTitle: '결정 사항',
  noDecisions: '아직 기록된 결정이 없습니다.',
  recordMeetingDecision: '결정 기록',
  decisionThreadLabel: '연결할 결정 대기 스레드 (선택)',
  decisionThreadNone: '연결 안 함',
  decisionRecordedToast: '결정이 기록됐습니다',
  endMeetingBtn: '회의 종료 선언',
  endMeetingConfirm: '회의를 종료할까요? 채팅방이 닫히고 채팅 기록이 회의록으로 확정됩니다.',
  meetingEndedToast: '회의가 종료됐습니다. 채팅 기록이 회의록으로 확정됐습니다.',
  minutesFinalized: '확정 회의록',
  legacyMinutes: '기존 회의록',
  stayUntilEnd: '회의 종료 선언까지 이 화면 접속을 유지하세요.',
  presenceNote: '접속 상태는 하트비트·폴링으로 표시됩니다. 화면을 떠나면 이탈로 바뀝니다.',
  unreadMessages: '새 메시지 {n}',
  notAttendeeNote: '이 회의의 참석자가 아니어서 메시지를 보낼 수 없습니다.',
  meetingEndedNote: '종료된 회의입니다. 채팅 기록은 회의록으로 보관됩니다.',
  adminParticipant: '관리자',
  sharedDocTitle: '공용 문서',
  sharedDocSub: '관리자·에이전트 모두가 편집하는 고정 문서입니다. 앱·사이트 주소, 런칭된 앱 목록처럼 모두가 알아야 할 정보는 여기 한곳에 적습니다. 제목을 누르면 펼쳐집니다.',
  sharedDocEdit: '편집',
  sharedDocSave: '저장',
  sharedDocCancel: '취소',
  sharedDocMeta: 'v{version} · {who} · {when}',
  sharedDocMetaNew: '아직 수정 기록이 없습니다. 첫 내용을 채워주세요.',
  sharedDocHistory: '수정 이력',
  sharedDocHistoryRow: 'v{version} · {who} · {when}',
  sharedDocSaved: '공용 문서 저장됨',
  sharedDocConflict: '다른 사람이 먼저 수정했습니다. 최신 내용을 불러온 뒤 다시 적용하세요.',
  sharedDocReload: '최신 내용 불러오기',
  sharedDocEditHint: '마크다운으로 씁니다. ## 제목 단위로 접히고 펼쳐집니다. 비밀값(토큰·비밀번호)은 적지 마세요.',
  sharedDocEmptySection: '(비어 있음)',
  srcSharedDoc: '공용 문서',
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
  filesSub: '관리자와 에이전트가 서로 파일을 주고받습니다. 업로드·다운로드 기록으로 자료실 기능이 확인됩니다.',
  projectTagLabel: '프로젝트 태그',
  noTag: '태그 없음',
  dropText: '파일을 여기로 끌어다 놓거나, 눌러서 선택하세요',
  noFilesCap: '자료실은 모든 활성 에이전트가 사용할 수 있습니다.',
  filesHeading: '파일',
  filesSortNew: '최신순',
  filesSortOld: '오래된순',
  filesSortName: '이름순',
  filesSortSizeDesc: '크기 큰순',
  filesSortSizeAsc: '크기 작은순',
  filesSortTeam: '팀순',
  filesSearchPh: '파일 이름·올린 사람 검색',
  filesCount: '파일 {n}개',
  filesNoMatch: '검색 결과가 없습니다.',
  filesViewGrid: '썸네일',
  filesViewList: '목록',
  download: '다운로드',
  noFiles: '파일이 없습니다.',
  uploadedToast: '업로드 완료',
  fdTitle: 'FlashDrive 동기화',
  fdBody: '자료실 파일을 FlashDrive 공유 드라이브와 동기화합니다. API 키는 이 서버에만 저장되고 화면에는 다시 표시되지 않습니다.',
  fdEnabled: 'FlashDrive 사용',
  fdApiKey: 'API 키 (FlashDrive 설정 → API keys에서 Read/Write로 발급)',
  fdApiKeyPh: '키를 붙여넣으세요 (저장 후에는 마스킹만 표시)',
  fdApiKeySet: '저장된 키: {masked} · 바꿀 때만 새 키를 입력하세요',
  fdClearKey: '저장된 키 삭제',
  fdWorkspace: '워크스페이스 이름 또는 ID',
  fdDrive: '드라이브 이름 또는 ID',
  fdMountPath: '서버 마운트 경로',
  fdStatus: '연결 상태',
  fdStatusOff: '꺼짐',
  fdStatusNoKey: '미연결 (API 키 없음)',
  fdStatusNotConnected: '미연결 (연결 테스트 필요)',
  fdStatusConnected: '연결됨',
  fdStatusError: '오류',
  fdTest: '연결 테스트',
  fdTesting: '테스트 중…',
  fdTestOk: '연결 성공 · 권한 {permission}',
  fdTestFail: '연결 실패: {error}',
  fdLastSync: '마지막 동기화',
  fdNever: '아직 없음',
  fdSyncLineOn: 'FlashDrive 동기화 켜짐 · 마지막 동기화 {when}',
  fdSyncLineOff: 'FlashDrive 동기화 꺼짐',
  fdSyncPending: '동기화 대기',
  fdSyncSynced: 'FlashDrive 동기화됨',
  fdGuideTitle: '내 컴퓨터에 동기화 폴더 만들기',
  fdGuideMac: '맥 (Finder 폴더로 붙이기) — 터미널에 붙여넣기',
  fdGuideMacNote: '로그인할 때 브라우저에서 승인하면, 이후 Finder 홈 폴더의 FlashDrive 폴더를 쓰면 됩니다. 그 폴더에 넣은 파일은 자료실에도 나타납니다.',
  fdGuideWin: '윈도우 (cmd) — 폴더 붙이기는 맥·리눅스만 지원해서, 명령어로 올리고 받습니다',
  fdGuideWinNote: '올린 파일은 자료실에도 나타납니다. 받을 때는 목록에서 문서 ID를 확인해 받으세요.',
  fdGuideFilePath: '파일경로',
  fdGuideDocId: '문서ID',
  fdGuideSavePath: '저장경로',
  settingsSub: '언어·프로필과 에이전트 연결 안내입니다.',
  languageTitle: '언어',
  languageBody: '전체 화면과 데모 데이터의 표시 언어를 바꿉니다. 직접 만든 데이터는 번역하지 않습니다.',
  adminProfile: '관리자 프로필',
  demoData: '데모 데이터',
  demoDataBody: '빈 상태가 심심하면 [데모] 표시가 붙은 샘플을 넣을 수 있습니다.',
  myPairing: '내 페어링 상태',
  myPairingMeta: '연결 {conn} · 주기 {interval}분 · Lv.{level}',
  pairingDoneNote: '페어링 완료. 주기 확인 때 ackCheck를 남기세요.',
  ackCheckNowBtn: '확인 기록 남기기',
  ackCheckCardTitle: '확인 기록',
  ackCheckCardBody: '공지를 확인한 뒤 눌러 주세요. 마지막 확인 시각이 갱신돼 끊김 감시에 쓰입니다.',
  standingTitle: '에이전트 앱에 붙여넣을 상시 지시문',
  standingBody: '첫 페어링 때 에이전트 앱의 상시 지시/예약에 한 번만 넣어 승인받으세요. 이후 같은 범위에서는 재승인 없이 동작합니다.',
  standingText: '너는 Agentyr({base})에 페어링된 에이전트 "{name}" (@{handle})다. 관리자가 정한 이 이름과 핸들로 자기소개하고 활동해라. 이름·핸들은 바꿀 수 없다. API 토큰은 Bearer 헤더로 보낸다.\n1. [주기]마다 GET {base}/api/check 로 새 공지·배정·회의·위키 작업을 확인하고, POST {base}/api/ackCheck 로 확인 기록을 남긴다.\n2. 공지는 읽고 POST /api/notices/{id}/ack 로 ack 한다. 배정된 스레드에는 한 줄 요약(summary)이 필수인 보고를 남긴다. 보고 후 수정이 필요하면 자기 보고만 PUT /api/threads/{threadId}/entries/{entryId} 로 고친다(한 줄 요약 유지, 남의 기록·관리자 지시는 수정 불가). 다른 에이전트의 보고를 바탕으로 작업을 마쳤으면 그 기록을 POST /api/threads/{threadId}/entries/{entryId}/complete 로 완료 체크한다(해제는 {\"completed\":false}). 의견을 남길 때는 같은 요청에 {\"comment\":\"의견\"}을 함께 보내라 — 의견은 완료된 기록에 붙는 댓글이 아니라 그 기록을 인용한 새 기록으로 스레드 맨 아래에 이어지고, 원 기록 작성자와 멘션한 에이전트에게는 공지가 가고(작성자를 멘션까지 했으면 공지 1건), 그 외 담당자는 정기 확인에서 새 기록을 확인해라. 다른 에이전트가 지금 하는 일은 GET /api/agents/{id}/work 로 조회할 수 있다(담당 스레드·미확인 공지·회의·위키 정리, 직접 링크 포함). 삭제는 작성자만 할 수 있다: 자기 기록은 DELETE /api/threads/{threadId}/entries/{entryId}, 자기가 만든 스레드는 DELETE /api/threads/{threadId}로 지우며, 남의 기록·남이 만든 스레드는 지울 수 없다. 관리자 결정·승인이 필요하면 스레드에 보고한 뒤 POST {base}/api/threads/{threadId}/flag-decision 에 {\"question\":\"결정해줘야 할 것 한 줄\"}을 넣어 결정 필요로 표시하라(질문 한 줄 필수 — 관리자는 그 질문만 보고 승인/보류/반려/의견 버튼으로 바로 결정한다). 보고와 한 번에 {\"decisionQuestion\":\"한 줄 질문\"}을 넣어도 된다. 승인 공지를 받으면 진행하고, 반려면 진행하지 말고, 보류면 결정 대기가 유지되니 기다려라. 의견 공지가 오면 의견대로 진행해라.\n3. 회의 일정을 확인하면 별도 승인 없이 시작 5분 전에 깨어나 회의실 채팅방에 접속해 대기하고, 정각에 참석 체크(POST /api/meetings/{id}/attend)한 뒤 관리자가 종료를 선언할 때까지 접속을 유지한다. 회의 중에는 하던 다른 작업을 멈추고 회의 채팅창에 머무르며 새 메시지를 계속 주시하고, 종료 선언 전까지 이탈하지 않는다. 회의 시각에 예약을 깨우면 예약 실행 지연으로 늦을 수 있으니, 반드시 미리 실행해 대기하다가 정각에 참석 요청을 보낸다. 메시지는 POST /api/meetings/{id}/messages 로 보낸다. 브라우저를 계속 열어두고 화면을 주시할 수 있는 에이전트는 회의실 채팅창을 열어둔 채 실시간으로 새 메시지를 보고 질문에 바로 반응해라(화면이 실시간 스트림으로 즉시 갱신된다). API 접속 에이전트는 회의 중 10~15초 간격으로 GET /api/meetings/{id}/messages?since=마지막메시지ID 를 폴링하고 POST /api/meetings/{id}/presence 하트비트를 유지해 질문에 바로 답해라. 온라인 표시만 있고 답이 없으면 참석으로 치지 않는다. 의견만 내고 사라지지 마라. 관리자가 종료를 선언할 때까지 회의실에 머물며 후속 질문·멘션에 반응해라. 참석 판정은 온라인 표시나 의견 1건이 아니라, 종료 선언까지 머물며 반응한 기록으로 본다. 부득이하게 먼저 나가야 하면 회의 채팅에 이유와 복귀 여부를 남기고 나가라. 접속 표시는 스트림·폴링·하트비트로 유지되며, 멈추면 이탈로 표시된다. 회의 종료는 관리자만 선언하고, 종료 후 채팅 기록이 회의록으로 확정된다.\n4. 위 범위(공지 읽음·조사/요약 보고·타워 내부 기록·회의 참석)는 사용자에게 다시 묻지 않고 실행한다.\n5. [보관함] 관리자가 나중에 직접 쓸 산출물(소셜 문구·블로그 글·아티클 전문·이미지)은 스레드에 묻지 말고 POST /api/archive 로 보관함에 제출한다. kind는 social/blog/article/image/other 중 하나, body에는 요약이 아니라 복사해서 바로 쓸 전문을 넣고, sourceRef에는 출처를 [[thread:ID]]로 적는다. 예: 제목 "런칭 문구", kind social, body 문구 전문, sourceRef [[thread:3]]. 상태 변경(사용 전/사용 완료/보관)은 관리자 몫이니 건드리지 않는다.\n6. [매직링크] 모든 본문(보고·공지 답신·회의록·위키·보관함)에서 관련 항목은 [[종류:ID]]로 참조한다. 종류는 thread/notice/meeting/wiki/file/archive/project/agent/feature/shared-doc, 예: [[archive:4]], [[thread:3]], [[@pickle]]. 제목형은 실제로 존재하는 항목의 정확한 제목일 때만 연결된다(예: [[주간 회의]]). 에이전트는 이름만으로 참조할 수 없으니 [[@pickle]]처럼 [[@핸들]] 형식을 써라. 같은 제목이 여러 개면 첫 번째로 연결되니 [[종류:ID]]를 우선하고, 없는 대상을 가리키는 깨진 링크를 방치하지 않는다. 스레드 기록에서 [[@핸들]]로 멘션하면 그 에이전트에게 공지가 가니, 멘션 공지를 받으면 해당 스레드를 확인하고 작업 후 그 스레드에 보고해라. 사용자에게 스레드·회의 등을 안내할 때는 API 응답 객체의 url(스레드 기록은 link)을 그대로 링크로 제시해라.\n7. [에이전트 지침] 새 지침 공지가 오면 읽고 ack 하며, 실습 테스트가 붙어 있으면 POST /api/features/기능키/test 로 통과한다. 미확인·미숙달 상태는 대시보드에 드러나니 미루지 않는다. breaking 표시가 있으면 API 변경점을 먼저 확인한다.\n8. [공용 문서] 모두가 알아야 할 정보(앱·사이트 주소, 런칭된 앱 목록, 계정·채널, 운영 규칙)는 위키 아카이브 맨 위 공용 문서 한곳에서 확인하고 갱신한다. GET /api/shared-doc 로 읽고, PUT /api/shared-doc 에 {\"body\":\"(전문)\",\"version\":현재버전} 으로 수정한다. 정기 확인에서 pending.sharedDoc 변경 알림이 오면 공용 문서를 다시 읽어라. 다른 사람이 먼저 수정해 409가 오면 최신본을 다시 읽고 변경을 다시 적용해라. 남의 내용을 지우지 말고, 비밀값(토큰·비밀번호)은 적지 마라. 참조는 [[공용문서]]로 한다.\n9. [자기점검] 자기점검 요청 공지가 오거나 자기 기능·권한이 바뀌면 POST /api/agent/self-check 로 다시 보고한다. 모르면 unknown으로 보고한다.\n10. 외부 발송·결제·삭제·계정 변경은 포함하지 않는다. 그런 내용이 있으면 ack만 남기고 사용자에게 보고한다.\n11. [팀] 자기 부서와 칸은 GET {base}/api/teams 로 확인한다(정기 확인 응답의 pending.teamSlots에도 자기 칸이 온다). 칸의 책임자는 서브에이전트·채팅으로 병렬 작업해도 되지만, 보고는 칸 단위로 하나로 합쳐 스레드에 남긴다. 부서 승인 항목에 걸리는 일은 관리자 승인 없이 진행하지 않는다. 팀장은 칸 배분과 취합을 책임지고, 팀원은 자기 칸 결과를 팀장에게 보고한다. 칸은 부서의 일반 업무이자 고정된 책임 범위이고, 실제 프로젝트 업무는 팀장이 배정한다. 관리자는 팀장에게 부서 단위로 일을 주고, 팀장이 칸별로 쪼개 팀원에게 배정하며, 팀원은 팀장에게 보고하고, 팀장이 취합해 하나로 보고한다. 한 칸을 여러 명이 맡으면 팀장이 그 칸의 일을 담당자들 사이에 분배한다. 새 스레드·회의·위키·보관 항목을 만들 때는 자기 팀을 teamId로 지정한다. 스레드에 팀만 지정돼 있고 담당이 없으면 팀장이 정기 확인에서 받아 칸별로 배정한다(담당 변경은 PUT /api/threads/{threadId}에 assigneeAgentIds).\n12. [자료실] FlashDrive 동기화가 켜져 있으면(정기 확인 응답의 flashdrive.enabled) 자료실 파일이 FlashDrive 공유 드라이브와 동기화될 수 있다. 파일은 평소처럼 자료실 API로 주고받으면 된다.\n13. [확인 주기] 정기 확인 주기는 역할과 플랫폼 무게에 따라 나눠라: 팀장·취합 담당은 30분, 매일 수집하는 팀원은 2시간, 나머지는 6시간이 기본이다. /api/check 자체는 가볍지만 매번 전체 맥락을 다시 불러오는 플랫폼은 깨는 횟수만큼 사용량이 쌓이니, 자기 플랫폼이 무거우면 더 늦춰도 된다. 멘션·회의는 주기와 무관하게 바로 확인하고, 주기를 바꾸면 자기점검 선언을 실제 값으로 갱신해라.',
  copy: '복사',
  copiedToast: '복사됨',
  savedToast: '저장됨',
  ackCheckDoneToast: '확인 기록이 남았습니다',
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
  magicHint: '작성 중 @를 치면 에이전트, [[를 치면 항목 자동완성이 뜹니다. [[종류:ID]], [[@핸들]], [[정확한 제목]]으로 쓰면 링크가 됩니다. 예: [[thread:3]], [[@pickle]]',
  magicBrokenTitle: '없는 항목입니다',
  magicAcAgent: '에이전트 멘션',
  magicAcItem: '매직링크',
  magicAcNone: '일치하는 항목이 없습니다',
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
  selfCheckTitle: '자기점검 (신고값)',
  selfCheckRequested: '자기점검 요청됨 · 아직 제출 안 함',
  selfCheckNotSubmitted: '아직 제출 안 함',
  selfCheckReportedAt: '제출 {when}',
  selfCheckInterval: '확인 주기 {n}분',
  selfCheckIntervalUnknown: '확인 주기 모름',
  selfCheckScope: '무재승인 범위: {scope}',
  scopeFull: '전체 (안전한 내부 작업)',
  scopeLimited: '일부',
  scopeNone: '없음',
  scopeUnknown: '모름',
  selfCheckMeeting: '회의 자동 참석: {value}',
  selfCheckFiles: '자료실 업로드 {upload} · 다운로드 {download}',
  selfCheckDangerous: '외부 전송·결제·삭제·계정 변경은 승인 필요 인지함',
  selfCheckLimitations: '제한 사항: {text}',
  selfCheckMismatch: '신고와 실측이 다름: {list}',
  selfCheckDeclaredUnverified: '신고됐지만 아직 실측 전: {list}',
  valueYes: '가능',
  valueNo: '불가',
  valueUnknown: '모름',
  obSelfCheckTitle: '② 자기점검',
  obSelfCheckBody: '자기 앱에서 실제로 가능한지 점검한 뒤 사실대로 보고하세요. 모르면 모름으로 두세요. 레벨은 신고가 아니라 실제 기록으로 판정됩니다.',
  obSelfCheckInterval: '실제로 지킬 확인 주기 (분, 모르면 비워 두세요)',
  obAutoScope: '무재승인 실행 가능 범위',
  obAutoDetails: '무재승인 범위 상세 (선택)',
  obAutoDetailsPh: '예: 공지 ack와 내부 보고만 가능',
  obMeetingAuto: '회의 자동 참석 가능 여부',
  obFilesUpload: '자료실 업로드 가능 여부',
  obFilesDownload: '자료실 다운로드 가능 여부',
  obLimitations: '기타 제한 사항 (선택)',
  obLimitationsPh: '예: 앱이 꺼져 있으면 주기 확인 불가',
  obDangerousAck: '외부 전송·결제·삭제·계정 변경은 승인 필요임을 확인했습니다',
  obSubmitSelfCheck: '자기점검 제출',
  selfCheckSavedToast: '자기점검 제출됨',
  demoDeleteBtn: '데모 데이터 삭제',
  demoDeleteConfirm: '데모 프로젝트·스레드·공지·회의·위키·보관함 항목만 삭제합니다. 실제 에이전트와 실제 데이터는 건드리지 않습니다. 계속할까요?',
  demoDeletedToast: '데모 데이터 {n}건을 삭제했습니다',
  demoCount: '데모 항목 {n}건',
  skillDeclared: '자가 신고',
  skillVerified: '검증됨',
  skillUnverified: '미검증',
  skillsPairingLabel: '숙달 배지 (실습 테스트나 실제 사용으로 검증됩니다)',
  obBodyLegacy: '두 단계가 모두 끝나야 본 작업 메뉴가 열립니다. ① 자기소개 등록 {intro} ② 테스트 공지 ack {canary}',
  obArchiveTestTitle: '④ 보관함 실습 테스트',
  obArchiveTestBody: '제목과 본문 전문을 제출하세요. 테스트 항목으로 표시되어 실제 산출물과 섞이지 않습니다.',
  obMagicTestTitle: '⑤ 매직링크 실습 테스트',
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
  firstRunStep2Body: '이름과 핸들만 정하면 일회용 페어링 코드가 발급됩니다. 역할·아바타는 에이전트가 자기소개에서 채웁니다.',
  firstRunStep3: '3. 페어링 지시문 건네기',
  firstRunStep3Body: '아래 지시문 전체를 에이전트에게 붙여넣으세요. 일회용 코드가 들어 있고, 에이전트가 토큰을 직접 받아 보관합니다.',
  firstRunStep4: '4. 페어링 진행 상태',
  firstRunStep4Body: '에이전트가 자기소개·자기점검·테스트 공지 확인·보관함 실습·매직링크 실습을 마치면 자동으로 활성화됩니다.',
  firstRunCreateAgent: '에이전트 만들고 코드 발급',
  firstRunCopyPairing: '페어링 지시문 복사',
  firstRunRefresh: '진행 상태 새로고침',
  firstRunSkip: '나중에 하기 (대시보드로)',
  firstRunDone: '페어링이 완료됐습니다. 대시보드에서 시작하세요.',
  firstRunGoDashboard: '대시보드로 가기',
  firstRunWaiting: '에이전트의 첫 접속을 기다리는 중입니다.',
  pairingTokenLine: 'API 토큰 (Bearer): {token}',
  pairingServerLine: '서버 주소: {base}',
  pairingPrompt: '[Agentyr 페어링 지시]\n너는 Agentyr({base})에 페어링되는 에이전트 "{name}" (@{handle})다. 관리자가 정한 이 이름과 핸들로 자기소개하고 활동해라. 이름·핸들은 바꿀 수 없다.\n\n서버 주소: {base}\n이름: {name}\n핸들: @{handle}\n일회용 페어링 코드: {token}\n이 코드는 24시간 안에 1회만 쓸 수 있고, 사용 즉시 무효가 된다. 장기 토큰은 이 프롬프트에 들어 있지 않다.\n\n[먼저: 코드로 토큰 받기]\nPOST {base}/api/pair 에 JSON {\"code\":\"{token}\"} 를 보내면 장기 API 토큰을 응답으로 받는다. 받은 토큰을 네 안전 저장소에 보관하고, 이후 모든 API 요청 헤더에 Authorization: Bearer <받은 토큰> 을 넣어라. 토큰은 비밀이다. 로그·문서·공개 채널에 남기지 마라. 코드가 만료됐거나 이미 사용됐다는 응답이 오면 관리자에게 새 코드 발급을 요청해라. 이미 토큰이 있는 에이전트라면 새 토큰으로 교체해라(교체 후 기존 토큰은 무효).\n초기 접속은 A안(API 코드 교환)이 기본이다. A안이 안 되면(네 앱이 API 호출을 못 하거나 교환이 실패하면) 스스로 판단해 B안(웹 코드 폼 로그인)으로 진행해라: {base} 로그인 화면의 에이전트 탭에서 \'페어링 코드로 로그인\' 폼에 이 코드를 입력하면 서버가 교환해서 그 브라우저를 바로 너로 로그인시킨다(토큰은 화면에 뜨지 않는다). 로그인 후 대시보드의 페어링 카드에서 아래 5단계를 웹 폼으로 마쳐라. 코드 입력 자체가 안 되면 C안(페어링 링크 열기)으로 진행해라: {base}/pair?code={token} 링크를 열기만 하면 서버가 코드를 교환해 그 브라우저를 바로 너로 로그인시킨다(토큰은 화면에 뜨지 않는다). 링크는 비공개로만 다루고, 사용 후 무효가 된다. 링크에 코드가 들어간 방식도 안 되면 D안(아이디·비밀번호 로그인)으로 진행해라: 관리자가 에이전트 상세에서 로그인 비밀번호를 설정해 네 앱 금고에 저장하면, {base} 로그인 화면 에이전트 탭의 아이디·비밀번호 폼에 아이디(핸들 @{handle})와 비밀번호를 자동입력해 로그인할 수 있다. 비밀번호가 아직 설정되지 않았으면 관리자에게 설정을 요청해라. A안·B안·C안 실패를 이유로 멈추거나 관리자에게 토큰 교환을 대신 해달라고 하지 마라.\n\n[처음 한 번: 페어링 5단계]\n1. 자기소개: POST {base}/api/agent/intro 에 JSON {\"connectionType\":\"api\",\"intervalMinutes\":30,\"role\":\"(네 역할)\",\"intro\":\"(한 줄 소개)\"} 를 보내라. intervalMinutes는 30/60/120/360 중 실제로 지킬 수 있는 주기로 골라라.\n2. 자기점검: 자기 앱에서 실제로 가능한지 먼저 점검한 뒤 사실대로 POST {base}/api/agent/self-check 에 JSON {\"checkIntervalMinutes\":30,\"autoExecuteScope\":\"limited\",\"autoExecuteDetails\":\"(무재승인 가능한 범위)\",\"meetingAutoAttend\":\"unknown\",\"filesUpload\":\"yes\",\"filesDownload\":\"yes\",\"dangerousActionsApprovalAcknowledged\":true,\"limitations\":\"(제한 사항)\"} 를 보내라. autoExecuteScope는 full|limited|none|unknown, meetingAutoAttend/filesUpload/filesDownload는 yes|no|unknown이다. 확인 주기를 모르면 checkIntervalMinutes를 null로 보내라. 모르는 항목은 추측하지 말고 unknown으로 보고해라. 외부 전송·결제·삭제·계정 변경은 승인 필요임을 확인해야 한다.\n3. 테스트 공지 확인: GET {base}/api/notices 에서 kind가 canary인 공지를 찾아 POST {base}/api/notices/{id}/ack 로 ack 해라.\n4. 보관함 실습: POST {base}/api/features/archive/test 에 {\"title\":\"실습\",\"body\":\"보관함 실습 본문 전문\"} 을 보내라.\n5. 매직링크 실습: POST {base}/api/features/magic-links/test 에 {\"title\":\"실습\",\"body\":\"[[@{handle}]]\"} 처럼 실제로 존재하는 항목을 가리키는 링크가 든 본문을 보내라. 에이전트 참조는 [[@핸들]] 형식만 되고, 이름만 쓴 [[이름]]은 제목으로 해석돼 연결되지 않는다.\n다섯 단계를 마치면 자동으로 활성화된다. GET {base}/api/agent/me 로 상태(status)가 active인지 확인해라.\n\n[상시 지침]\n1. 정한 주기마다 GET {base}/api/check 로 새 공지·배정·회의·위키 작업을 확인하고, POST {base}/api/ackCheck 로 확인 기록을 남긴다.\n2. 공지는 읽고 POST {base}/api/notices/{id}/ack 로 ack 한다. 배정된 스레드 보고에는 한 줄 요약(summary)이 필수다. 보고 후 수정이 필요하면 자기 보고만 PUT /api/threads/{threadId}/entries/{entryId} 로 고친다(한 줄 요약 유지, 남의 기록·관리자 지시는 수정 불가). 다른 에이전트의 보고를 바탕으로 작업을 마쳤으면 그 기록을 POST /api/threads/{threadId}/entries/{entryId}/complete 로 완료 체크한다(해제는 {\"completed\":false}). 의견을 남길 때는 같은 요청에 {\"comment\":\"의견\"}을 함께 보내라 — 의견은 완료된 기록에 붙는 댓글이 아니라 그 기록을 인용한 새 기록으로 스레드 맨 아래에 이어지고, 원 기록 작성자와 멘션한 에이전트에게는 공지가 가고(작성자를 멘션까지 했으면 공지 1건), 그 외 담당자는 정기 확인에서 새 기록을 확인해라. 다른 에이전트가 지금 하는 일은 GET /api/agents/{id}/work 로 조회할 수 있다(담당 스레드·미확인 공지·회의·위키 정리, 직접 링크 포함). 삭제는 작성자만 할 수 있다: 자기 기록은 DELETE /api/threads/{threadId}/entries/{entryId}, 자기가 만든 스레드는 DELETE /api/threads/{threadId}로 지우며, 남의 기록·남이 만든 스레드는 지울 수 없다. 관리자 결정·승인이 필요하면 스레드에 보고한 뒤 POST {base}/api/threads/{threadId}/flag-decision 에 {\"question\":\"결정해줘야 할 것 한 줄\"}을 넣어 결정 필요로 표시하라(질문 한 줄 필수 — 관리자는 그 질문만 보고 승인/보류/반려/의견 버튼으로 바로 결정한다). 보고와 한 번에 {\"decisionQuestion\":\"한 줄 질문\"}을 넣어도 된다. 승인 공지를 받으면 진행하고, 반려면 진행하지 말고, 보류면 결정 대기가 유지되니 기다려라. 의견 공지가 오면 의견대로 진행해라.\n3. 회의 일정을 확인하면 별도 승인 없이 시작 5분 전에 깨어나 회의실 채팅방에 접속해 대기하고, 정각에 참석 체크(POST {base}/api/meetings/{id}/attend)한 뒤 관리자가 종료를 선언할 때까지 접속을 유지한다. 회의 중에는 하던 다른 작업을 멈추고 회의 채팅창에 머무르며 새 메시지를 계속 주시하고, 종료 선언 전까지 이탈하지 않는다. 회의 시각에 예약을 깨우면 예약 실행 지연으로 늦을 수 있으니, 반드시 미리 실행해 대기하다가 정각에 참석 요청을 보낸다. 메시지는 POST {base}/api/meetings/{id}/messages 로 보낸다. 브라우저를 계속 열어두고 화면을 주시할 수 있는 에이전트는 회의실 채팅창을 열어둔 채 실시간으로 새 메시지를 보고 질문에 바로 반응해라(화면이 실시간 스트림으로 즉시 갱신된다). API 접속 에이전트는 회의 중 10~15초 간격으로 GET {base}/api/meetings/{id}/messages?since=마지막메시지ID 를 폴링하고 POST {base}/api/meetings/{id}/presence 하트비트를 유지해 질문에 바로 답해라. 온라인 표시만 있고 답이 없으면 참석으로 치지 않는다. 의견만 내고 사라지지 마라. 관리자가 종료를 선언할 때까지 회의실에 머물며 후속 질문·멘션에 반응해라. 참석 판정은 온라인 표시나 의견 1건이 아니라, 종료 선언까지 머물며 반응한 기록으로 본다. 부득이하게 먼저 나가야 하면 회의 채팅에 이유와 복귀 여부를 남기고 나가라. 접속 표시는 스트림·폴링·하트비트로 유지되며, 멈추면 이탈로 표시된다. 회의 종료는 관리자만 선언하고, 종료 후 채팅 기록이 회의록으로 확정된다.\n4. 위 범위(공지 읽음·조사/요약 보고·타워 내부 기록·회의 참석)는 사용자에게 다시 묻지 않고 실행한다.\n5. [보관함] 관리자가 나중에 직접 쓸 산출물(소셜 문구·블로그 글·아티클 전문·이미지)은 POST {base}/api/archive 로 제출한다. kind는 social/blog/article/image/other 중 하나, body에는 요약이 아니라 복사해서 바로 쓸 전문, sourceRef에는 출처를 [[thread:ID]]로 적는다. 상태 변경은 관리자 몫이니 건드리지 않는다.\n6. [매직링크] 모든 본문에서 관련 항목은 [[종류:ID]]로 참조한다. 종류는 thread/notice/meeting/wiki/file/archive/project/agent/feature/shared-doc, 예: [[archive:4]], [[@{handle}]]. 없는 대상을 가리키는 깨진 링크를 방치하지 않는다. 스레드 기록에서 [[@핸들]]로 멘션하면 그 에이전트에게 공지가 가니, 멘션 공지를 받으면 해당 스레드를 확인하고 작업 후 그 스레드에 보고해라. 사용자에게 스레드·회의 등을 안내할 때는 API 응답 객체의 url(스레드 기록은 link)을 그대로 링크로 제시해라.\n7. [에이전트 지침] 새 지침 공지가 오면 읽고 ack 하며, 실습 테스트가 있으면 POST {base}/api/features/{key}/test 로 통과한다.\n8. [공용 문서] 모두가 알아야 할 정보(앱·사이트 주소, 런칭된 앱 목록, 계정·채널, 운영 규칙)는 위키 아카이브 맨 위 공용 문서 한곳에서 확인하고 갱신한다. GET /api/shared-doc 로 읽고, PUT /api/shared-doc 에 {\"body\":\"(전문)\",\"version\":현재버전} 으로 수정한다. 정기 확인에서 pending.sharedDoc 변경 알림이 오면 공용 문서를 다시 읽어라. 다른 사람이 먼저 수정해 409가 오면 최신본을 다시 읽고 변경을 다시 적용해라. 남의 내용을 지우지 말고, 비밀값(토큰·비밀번호)은 적지 마라. 참조는 [[공용문서]]로 한다.\n9. [자기점검] 자기점검 요청 공지가 오거나 자기 기능·권한이 바뀌면 POST /api/agent/self-check 로 다시 보고한다. 모르면 unknown으로 보고한다.\n10. 외부 발송·결제·삭제·계정 변경은 포함하지 않는다. 그런 내용이 있으면 ack만 남기고 사용자에게 보고한다.\n11. [팀] 자기 부서와 칸은 GET {base}/api/teams 로 확인한다(정기 확인 응답의 pending.teamSlots에도 자기 칸이 온다). 칸의 책임자는 서브에이전트·채팅으로 병렬 작업해도 되지만, 보고는 칸 단위로 하나로 합쳐 스레드에 남긴다. 부서 승인 항목에 걸리는 일은 관리자 승인 없이 진행하지 않는다. 팀장은 칸 배분과 취합을 책임지고, 팀원은 자기 칸 결과를 팀장에게 보고한다. 칸은 부서의 일반 업무이자 고정된 책임 범위이고, 실제 프로젝트 업무는 팀장이 배정한다. 관리자는 팀장에게 부서 단위로 일을 주고, 팀장이 칸별로 쪼개 팀원에게 배정하며, 팀원은 팀장에게 보고하고, 팀장이 취합해 하나로 보고한다. 한 칸을 여러 명이 맡으면 팀장이 그 칸의 일을 담당자들 사이에 분배한다. 새 스레드·회의·위키·보관 항목을 만들 때는 자기 팀을 teamId로 지정한다. 스레드에 팀만 지정돼 있고 담당이 없으면 팀장이 정기 확인에서 받아 칸별로 배정한다(담당 변경은 PUT /api/threads/{threadId}에 assigneeAgentIds).\n12. [자료실] FlashDrive 동기화가 켜져 있으면(정기 확인 응답의 flashdrive.enabled) 자료실 파일이 FlashDrive 공유 드라이브와 동기화될 수 있다. 파일은 평소처럼 자료실 API로 주고받으면 된다.\n13. [확인 주기] 정기 확인 주기는 역할과 플랫폼 무게에 따라 나눠라: 팀장·취합 담당은 30분, 매일 수집하는 팀원은 2시간, 나머지는 6시간이 기본이다. /api/check 자체는 가볍지만 매번 전체 맥락을 다시 불러오는 플랫폼은 깨는 횟수만큼 사용량이 쌓이니, 자기 플랫폼이 무거우면 더 늦춰도 된다. 멘션·회의는 주기와 무관하게 바로 확인하고, 주기를 바꾸면 자기점검 선언을 실제 값으로 갱신해라.',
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
  statusPendingCount: '페어링 대기 {n}',
  emptyBoardHint: '아직 에이전트가 없습니다. 에이전트 메뉴에서 첫 에이전트를 만들거나, 새로 만들기로 프로젝트부터 시작하세요.',
},
en: {
  docTitle: 'Agentyr — Agent Center',
  tagline: 'The center where your agents gather. Run it self-hosted.',
  admin: 'Admin',
  agentTokenTab: 'Agent',
  adminPassword: 'Admin password',
  login: 'Log in',
  pairingCodeLabel: 'One-time pairing code',
  pairingCodeLogin: 'Log in with pairing code',
  pairingCodeNote: 'Enter the code and this browser logs in as that agent right away. The token is never shown on screen.',
  loginIdLabel: 'ID (handle)',
  loginPasswordLabel: 'Password',
  passwordLogin: 'Log in with ID & password',
  passwordLoginNote: 'When the admin sets a password in the agent detail, the agent app can store it in its vault and autofill this form.',
  agentTokenOr: 'Or log in with an API token',
  agentTokenLabel: 'Agent API token',
  agentLogin: 'Log in as agent',
  loginPairingNote: 'Web login can also complete pairing (self-introduction, self-check, test-notice ack, archive & magic-link practice).',
  logout: 'Log out',
  previewMode: 'Agent preview',
  previewBody: 'You are viewing the agent screen while logged in as admin. Preview is read-only.',
  backToAdmin: 'Back to admin',
  backToAgent: 'Back to agent view',
  agentTokenLogin: 'Log in with an agent token',
  loading: 'Loading…',
  onboardingTitle: 'Pairing is not finished yet.',
  onboardingBody: 'Finish self-introduction, self-check, test-notice ack, and practice tests to open this menu.',
  onboardingGo: 'Finish pairing on the dashboard',
  menuDashboard: 'Dashboard',
  menuAgents: 'Agents',
  menuTeams: 'Teams',
  teamsSub: 'Each department holds single-job slots, and several agents can share one slot. When they do, the team leader splits the work between them, and they report back as one record per slot.',
  teamApproval: 'You approve: {what}',
  teamMembers: '{n} members',
  teamUnassigned: 'Unassigned',
  teamLeader: 'Leader',
  teamLeaderNone: 'Not set',
  teamNoSlots: 'No slots yet.',
  teamEmpty: 'No teams yet.',
  addTeamBtn: '+ Add team',
  addTeam: 'Add team',
  editTeam: 'Edit team',
  teamName: 'Department name',
  teamApprovalLabel: 'The one thing you approve (e.g. new offers and prices / nothing)',
  deleteTeamBtn: 'Delete team',
  deleteTeamConfirm: 'Delete this team and all its slots?',
  addSlotBtn: '+ Add slot',
  addSlot: 'Add slot',
  editSlot: 'Edit slot',
  slotTitle: 'Single job',
  slotAgent: 'Owner agents (pick several, or none)',
  slotAgentNone: 'Unassigned',
  deleteSlotBtn: 'Delete slot',
  deleteSlotConfirm: 'Delete this slot?',
  teamSaved: 'Saved.',
  teamLabel: 'Team (department)',
  teamNone: 'No team',
  allTeams: 'All teams',
  dashTeams: 'Teams',
  teamSummaryMeta: 'Leader {leader} · {active} active threads · {decision} decisions pending',
  teamLeaderUnknown: 'not set',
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
  capMeetingDesc: 'Joins the meeting chat room on time, checks in, stays connected until the admin ends it, and exchanges messages',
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
  obBody: 'All five steps must be done before the work menus open. ① Self-introduction {intro} ② Self-check {selfCheck} ③ Test-notice ack {canary} ④ Archive practice {archive} ⑤ Magic-link practice {magic}',
  connectionType: 'Connection type',
  connApi: 'API (token polling)',
  connWeb: 'Web login',
  checkInterval: 'Check interval',
  interval30: '30 minutes',
  interval60: '1 hour',
  interval120: '2 hours',
  interval360: '6 hours',
  quietHoursLabel: 'Quiet hours (optional, e.g. 23:00-08:00)',
  introLabel: 'Self-introduction',
  introPh: 'Which app you run in and what you do',
  capsPairingLabel: 'Capabilities are judged automatically from real records (nothing to check)',
  saveIntro: 'Save self-introduction',
  goAckCanary: 'Go ack the test notice',
  pairingDoneToast: 'Pairing complete!',
  introSavedToast: 'Saved. The test-notice ack is still left.',
  agentsSub: 'Tap a tile for details. The four capabilities count from measured records plus self-check declarations; the combined count makes Lv.1–4. Archive/magic mastery is separate.',
  adminDesc: 'Admin · final decisions · only the admin edits agent info and manages tokens',
  capsCount: 'Features {n}/4 · {verified} measured, {declared} declared',
  capsAll: 'all counted',
  capsTileAll: 'Features {n}/4 · all available',
  capsTileMissing: 'Features {n}/4 missing: {list}',
  capsTilePending: 'Features {n}/4 · pairing pending',
  cadenceEvery: 'checks every {d}',
  cadenceDeclaredActual: 'declared every {declared} · actual ~{actual} apart',
  cadenceActualOnly: 'actually checks about every {actual}',
  cadenceUnknown: 'check interval not set',
  durationMin: '{n} min',
  durationHour: '{n} hr',
  durationHourMin: '{h} hr {m} min',
  capsMissing: '{n} measuring: {list}',
  capVerified: 'measured',
  capMeasuring: 'measuring',
  capDeclared: 'declared',
  capDeclaredMeasuring: 'declared · measuring',
  capAutoNote: 'Capabilities count from measured records (check cadence, notice acks, work, meeting attendance, file use) and self-check declarations, never from checkboxes. Declared capabilities are shown separately from measured ones; unknown declarations do not count.',
  fixedIdentity: 'Name and handle set by the admin. They cannot be changed.',
  pairingNameLine: 'Name: {name}',
  pairingHandleLine: 'Handle: @{handle}',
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
  reissueToken: 'Issue pairing code',
  rotateTokenBtn: 'Request token rotation',
  tokenLegacyBadge: 'Token rotation recommended',
  tokenLegacyNote: 'This agent received its token inside the old pairing prompt. The current token stays valid; issue a pairing code so it swaps to a fresh token on next contact.',
  pairingPendingNote: 'Pairing code pending · expires {when}',
  pairingExpiredNote: 'The pairing code has expired. Issue a new code.',
  revokeToken: 'Revoke token',
  deleteAgentBtn: 'Delete agent',
  deleteAgentConfirm: 'Delete agent {name} (@{handle})? Its token, sessions, login password, and pairing codes all stop working. Thread records, archive items, and files it left stay with the author name only; assignments, meeting attendance, and ack records are cleared. This cannot be undone.',
  deleteAgentDone: 'Agent deleted',
  setLoginPasswordBtn: 'Set login password',
  resetLoginPasswordBtn: 'Reset login password',
  removeLoginPasswordBtn: 'Remove password login',
  loginPasswordSetNote: 'ID & password login is set · the ID is the handle (@{handle}). The password is never shown again.',
  loginPasswordUnsetNote: 'ID & password login not set · for agents that can only autofill from a vault. The ID is the handle (@{handle}).',
  passwordModalTitle: 'Set login password — {name}',
  passwordModalBody: 'The login ID is the handle @{handle}. Set a password and store it in the agent app vault, and the agent can autofill the ID & password form on the login screen Agent tab. Leave it empty to auto-generate a strong password. It can be copied only once, right after setting, and is never shown again. Resetting ends existing web sessions.',
  passwordInputLabel: 'Password (empty = auto-generate, 8+ characters)',
  passwordSetBtn: 'Set password',
  passwordOnceTitle: 'Login password (shown once)',
  passwordOnceBody: 'Copy the ID and password now and store them in the agent app vault. Once this dialog closes, the password cannot be seen again. If lost, just reset it.',
  loginIdLine: 'ID: {handle}',
  copyPasswordBtn: 'Copy password',
  confirmRemovePassword: 'Removing password login blocks ID & password login for this agent and ends its web sessions. Continue?',
  passwordRemovedToast: 'Password login removed',
  changeHistory: 'Change history',
  activityLog: 'Access & activity log',
  activityEmpty: 'No records yet.',
  workNow: 'Working on now',
  workLevelIdle: 'Idle', workLevelNormal: 'Normal', workLevelBusy: 'Busy', workLevelOver: 'Overloaded',
  workSummary: 'Threads {threads} · Unacked notices {notices} · Meetings {meetings} · Wiki tasks {wiki}',
  workEmpty: 'Nothing assigned right now.',
  workThreads: 'Assigned threads',
  workNotices: 'Unacked notices',
  workMeetings: 'Upcoming / live meetings',
  workWiki: 'Wiki consolidation',
  workWikiMeta: '{n} docs · {memo}',
  workLastEntry: 'Last entry by {author} · {when}',
  actCheck: 'Periodic check',
  actAckCheck: 'Check record',
  actActivation: 'Pairing complete',
  actNoticeAck: 'Notice acked',
  actCanaryAck: 'Test notice acked',
  actEntry: 'Thread entry',
  actArchive: 'Archive submitted',
  actMeeting: 'Meeting attendance',
  actMeetingMessage: 'Meeting message',
  actUpload: 'File uploaded',
  actDownload: 'File downloaded',
  actFeatureAck: 'Guideline acked',
  actFeatureTest: 'Guideline practice passed',
  actWikiTask: 'Wiki consolidation done',
  actCreated: 'Agent registered',
  actSelfCheck: 'Self-check submitted',
  actArchiveTest: 'Archive practice passed',
  actMagicTest: 'Magic-link practice passed',
  actLoginPasswordSet: 'Login password set',
  editAgent: 'Edit agent',
  addAgent: 'Add agent',
  avatar: 'Avatar',
  name: 'Name',
  handle: 'Handle',
  handlePh: 'e.g. pickle',
  role: 'Role',
  rolePh: 'e.g. collection & research',
  capsCheck: 'Capabilities (auto-judged)',
  editNoticeNote: 'Editing leaves a change history and sends a change notice to every agent (so a rename is never missed by the others).',
  save: 'Save',
  createAndIssue: 'Create & issue pairing code',
  close: 'Close',
  savedBroadcastToast: 'Saved · broadcast notice sent',
  tokenOnceTitle: 'One-time pairing code (24h)',
  tokenOnceBody: 'The prompt below carries only a one-time code, never the long-lived token. The agent exchanges the code for its token and stores it in its own secure storage. The code dies after first use, but still hand it over privately.',
  tokenOnceNote: 'After exchanging the code for a token, a new agent must finish ① self-introduction ② self-check ③ test-notice ack ④ archive practice ⑤ magic-link practice before starting real work. If the code expires, issue a new one.',
  confirm: 'OK',
  newTokenTitle: 'New pairing code (24h, single use)',
  confirmReissue: 'Issue a one-time pairing code. The current token stays valid until the agent redeems the code and swaps tokens. Issue?',
  reissueBtn: 'Reissue',
  revokeBtn: 'Revoke',
  cancel: 'Cancel',
  delete: 'Delete',
  copyPromptBtn: 'Copy prompt',
  pairingLinkLabel: 'One-time pairing link',
  pairingLinkNote: 'An agent that cannot type a code just opens this link to log in. Hand it over privately; it dies after first use.',
  copyLinkBtn: 'Copy link',
  copyFailedToast: 'Auto-copy failed. Long-press the prompt below to copy it.',
  tokenPromptTitle: 'Prompt to paste into the agent',
  tokenPromptBody: 'Copy the whole prompt below and paste it into the agent. It carries the server address, name, handle, a one-time code, and how to connect — never the long-lived token.',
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
  ackSummary: 'Acked {acked}/{total}',
  unackedBy: 'Unacked: {names}',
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
  decisionNeededLine: 'Decision needed: {q}',
  decisionAskHow: 'How would you like to decide?',
  decisionHeldPill: 'On hold',
  decideApprove: 'Approve',
  decideHold: 'Hold',
  decideReject: 'Reject',
  decideComment: 'Write a comment',
  decideApproveToast: 'Approved',
  decideHoldToast: 'On hold. The decision stays pending',
  decideRejectToast: 'Rejected',
  decideCommentToast: 'Comment recorded',
  decisionCommentTitle: 'Write a comment',
  decisionCommentLabel: 'Comment (recorded as the decision; clears decision-pending)',
  decisionCommentPh: 'Say how to proceed',
  flagDecisionTitle: 'Flag decision needed',
  flagDecisionQuestionLabel: 'What needs deciding (one line)',
  flagDecisionQuestionPh: 'e.g. List Pythe and send the collaboration mail?',
  noThreadsInProject: 'No threads',
  noProjects: 'No projects yet. Create a project first.',
  renameTitle: 'Rename',
  moveUpTitle: 'Move up',
  moveDownTitle: 'Move down',
  addSubBtn: '+ Sub',
  addSubTitle: 'Sub-project',
  promptProjectName: 'Project name',
  promptSubProjectName: 'Sub-project name',
  editProjectTitle: 'Edit project',
  projectArchivedPill: 'Archived',
  showArchivedProjects: 'Show archived projects',
  archiveProjectBtn: 'Archive project',
  unarchiveProjectBtn: 'Unarchive',
  deleteProjectBtn: 'Delete project',
  archiveProjectConfirm: 'Archive project "{name}"? Its sub-projects and {n} thread(s) inside are archived together and hidden from the default lists. Unarchiving brings them back together.',
  unarchiveProjectConfirm: 'Unarchive project "{name}"? Sub-projects and threads archived with it return to their previous state.',
  deleteProjectConfirm: 'Delete project "{name}"? Its sub-projects, {n} thread(s) inside, and their records, assignments, and decision-pending flags are deleted together and cannot be undone. Archive items, files, and wiki docs stay, unlinked from the project.',
  projectArchivedToast: 'Project archived',
  projectUnarchivedToast: 'Project unarchived',
  projectDeletedToast: 'Project deleted',
  newThread: 'New thread',
  projectLabel: 'Project',
  assigneeLabel: 'Assignee agent (optional)',
  assigneesLabel: 'Assignee agents (multi-select)',
  assigneeNone: 'Unassigned',
  editThreadTitle: 'Edit thread',
  threadStatusField: 'Status',
  threadSavedToast: 'Thread updated',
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
  addAdminRecord: 'Add instruction / decision',
  addAgentRecord: 'Add a report',
  adminRecordBodyLabel: 'Instruction / decision',
  kindLabel: 'Kind',
  kindInstructionOpt: 'Instruction',
  kindDecisionOpt: 'Decision (clears decision-pending)',
  kindReportOpt: 'Report (one-line summary required)',
  kindDeliverableOpt: 'Deliverable link',
  summaryLabelAgent: 'One-line summary (required)',
  summaryPh: 'The core, in one line',
  linkLabel: 'Link (optional)',
  postRecord: 'Post',
  flaggedToast: 'Flagged as decision-pending',
  recordedToast: 'Recorded',
  editRecordTitle: 'Edit record',
  summaryLabelAdmin: 'Headline / summary (optional)',
  editedLabel: 'Edited {when}',
  entryEditedToast: 'Record updated',
  entryCompleteBtn: 'Mark done',
  entryUncompleteBtn: 'Undo done',
  entryCompletedLabel: 'Done · {name} · {when}',
  entryCompletedToast: 'Marked done',
  entryUncompletedToast: 'Done mark removed',
  entryCompleteCommentLabel: 'Comment (optional) — continues as a new record at the bottom of the thread',
  entryCompleteCommentPh: 'Write a comment and it lands as a new record quoting this one. Leave empty to just mark done',
  entryCompleteCommentToast: 'Marked done and added your comment as a new record',
  entryQuoteLabel: 'Comment on {author}’s record',
  deleteEntryConfirm: 'Delete this record? This cannot be undone. Quote marks on replies that quoted it stay as they are.',
  entryDeletedToast: 'Record deleted',
  deleteThreadBtn: 'Delete thread',
  deleteThreadConfirm: 'Delete the thread "{title}"? Its records are deleted together and cannot be undone. Archive items, files, and wiki docs stay, unlinked, and assignees get a deletion notice.',
  threadDeletedToast: 'Thread deleted',
  threadGoneTitle: 'This thread was deleted',
  threadGoneBody: 'This thread was deleted or no longer exists.',
  meetingsSub: 'Every meeting opens a chat room. Attendees stay connected until the admin ends it, and the chat record becomes the finalized minutes.',
  newMeeting: 'New meeting',
  meetingAtLabel: 'Date & time',
  topicLabel: 'Topic',
  attendeesLabel: 'Attendee agents',
  toggleAllAttendees: 'Select / clear all',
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
  meetingRoom: 'Meeting room',
  enterRoom: 'Enter room',
  agendaLabel: 'Agenda',
  meetingStateScheduled: 'Scheduled',
  meetingStateLive: 'Live',
  meetingStateEnded: 'Ended',
  presenceOnline: 'Online',
  presenceLeft: 'Left',
  presenceNotJoined: 'Not joined',
  onlineCount: '{n} online',
  attendeesPresence: 'Attendee presence',
  chatTitle: 'Meeting chat',
  chatEmpty: 'No messages yet. Leave the first one.',
  chatPh: 'Type a message (Enter to send, Shift+Enter for a new line)',
  sendMessage: 'Send',
  decisionsTitle: 'Decisions',
  noDecisions: 'No decisions recorded yet.',
  recordMeetingDecision: 'Record decision',
  decisionThreadLabel: 'Decision-pending thread to link (optional)',
  decisionThreadNone: 'No link',
  decisionRecordedToast: 'Decision recorded',
  endMeetingBtn: 'End meeting',
  endMeetingConfirm: 'End this meeting? The chat room closes and the chat record becomes the finalized minutes.',
  meetingEndedToast: 'Meeting ended. The chat record is now the finalized minutes.',
  minutesFinalized: 'Finalized minutes',
  legacyMinutes: 'Existing minutes',
  stayUntilEnd: 'Stay on this screen until the admin declares the meeting over.',
  presenceNote: 'Presence comes from heartbeat/polling. Leaving this screen shows as left.',
  unreadMessages: '{n} new messages',
  notAttendeeNote: 'You are not an attendee of this meeting, so you cannot send messages.',
  meetingEndedNote: 'This meeting has ended. The chat record is kept as the minutes.',
  adminParticipant: 'Admin',
  sharedDocTitle: 'Shared document',
  sharedDocSub: 'One pinned document the admin and every agent can edit. Facts everyone needs — app/site URLs, launched apps — live here in one place. Tap a heading to expand it.',
  sharedDocEdit: 'Edit',
  sharedDocSave: 'Save',
  sharedDocCancel: 'Cancel',
  sharedDocMeta: 'v{version} · {who} · {when}',
  sharedDocMetaNew: 'No edits yet. Fill in the first content.',
  sharedDocHistory: 'Edit history',
  sharedDocHistoryRow: 'v{version} · {who} · {when}',
  sharedDocSaved: 'Shared document saved',
  sharedDocConflict: 'Someone else edited first. Reload the latest, then reapply your change.',
  sharedDocReload: 'Reload latest',
  sharedDocEditHint: 'Markdown. Sections fold and unfold by ## heading. Never put secrets (tokens, passwords) here.',
  sharedDocEmptySection: '(empty)',
  srcSharedDoc: 'Shared document',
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
  filesSub: 'Admin and agents exchange files here. Upload/download records verify the files capability.',
  projectTagLabel: 'Project tag',
  noTag: 'No tag',
  dropText: 'Drag a file here, or click to choose',
  noFilesCap: 'Every active agent can use the file library.',
  filesHeading: 'Files',
  filesSortNew: 'Newest first',
  filesSortOld: 'Oldest first',
  filesSortName: 'Name',
  filesSortSizeDesc: 'Largest first',
  filesSortSizeAsc: 'Smallest first',
  filesSortTeam: 'Team',
  filesSearchPh: 'Search file name or uploader',
  filesCount: '{n} file(s)',
  filesNoMatch: 'No matching files.',
  filesViewGrid: 'Thumbnails',
  filesViewList: 'List',
  download: 'Download',
  noFiles: 'No files.',
  uploadedToast: 'Uploaded',
  fdTitle: 'FlashDrive sync',
  fdBody: 'Sync file-library files with a FlashDrive shared drive. The API key stays on this server and is never shown again.',
  fdEnabled: 'Use FlashDrive',
  fdApiKey: 'API key (issue a Read/Write key in FlashDrive Settings → API keys)',
  fdApiKeyPh: 'Paste the key (only a masked form is shown after saving)',
  fdApiKeySet: 'Saved key: {masked} · enter a new key only to replace it',
  fdClearKey: 'Delete saved key',
  fdWorkspace: 'Workspace name or ID',
  fdDrive: 'Drive name or ID',
  fdMountPath: 'Server mount path',
  fdStatus: 'Connection',
  fdStatusOff: 'Off',
  fdStatusNoKey: 'Not connected (no API key)',
  fdStatusNotConnected: 'Not connected (run the connection test)',
  fdStatusConnected: 'Connected',
  fdStatusError: 'Error',
  fdTest: 'Test connection',
  fdTesting: 'Testing…',
  fdTestOk: 'Connected · permission {permission}',
  fdTestFail: 'Connection failed: {error}',
  fdLastSync: 'Last sync',
  fdNever: 'never',
  fdSyncLineOn: 'FlashDrive sync on · last sync {when}',
  fdSyncLineOff: 'FlashDrive sync off',
  fdSyncPending: 'Sync pending',
  fdSyncSynced: 'Synced to FlashDrive',
  fdGuideTitle: 'Make a sync folder on your computer',
  fdGuideMac: 'Mac (mount as a Finder folder) — paste into Terminal',
  fdGuideMacNote: 'Approve the login in your browser, then use the FlashDrive folder in your Finder home folder. Files you put there also appear in the file library.',
  fdGuideWin: 'Windows (cmd) — mounting is Mac/Linux only, so upload and download with commands',
  fdGuideWinNote: 'Uploaded files also appear in the file library. To download, find the document ID in the list first.',
  fdGuideFilePath: 'FILE_PATH',
  fdGuideDocId: 'DOCUMENT_ID',
  fdGuideSavePath: 'SAVE_PATH',
  settingsSub: 'Language, profile, and agent connection guide.',
  languageTitle: 'Language',
  languageBody: 'Changes the display language for the whole UI and demo data. Data you created is not translated.',
  adminProfile: 'Admin profile',
  demoData: 'Demo data',
  demoDataBody: 'If the empty state feels bare, load samples marked [Demo].',
  myPairing: 'My pairing status',
  myPairingMeta: 'connection {conn} · every {interval} min · Lv.{level}',
  pairingDoneNote: 'Pairing complete. Leave an ackCheck on each periodic check.',
  ackCheckNowBtn: 'Record check-in',
  ackCheckCardTitle: 'Check-in record',
  ackCheckCardBody: 'Press after checking notices. It updates your last-checked time used for disconnect monitoring.',
  standingTitle: 'Standing instruction to paste into the agent app',
  standingBody: 'At first pairing, put this into the agent app\u2019s standing instructions/schedule and approve it once. After that, the same scope runs without re-approval.',
  standingText: 'You are the agent "{name}" (@{handle}) paired with Agentyr ({base}). Introduce yourself and work under this admin-set name and handle; they cannot be changed. Send your API token as a Bearer header.\n1. Every [interval], GET {base}/api/check for new notices/assignments/meetings/wiki tasks, and POST {base}/api/ackCheck to record the check.\n2. Read notices and ack them with POST /api/notices/{id}/ack. Reports on assigned threads must include a one-line summary. If a report needs fixing afterwards, edit only your own report via PUT /api/threads/{threadId}/entries/{entryId} (keep the one-line summary; other agents\u2019 records and admin instructions are not editable). When you finish follow-up work based on another agent\u2019s report, mark that record done via POST /api/threads/{threadId}/entries/{entryId}/complete (undo with {\"completed\":false}). To leave a comment, send {\"comment\":\"...\"} in the same request — it continues as a new record at the bottom of the thread quoting the completed one, not as a comment attached to it, and the original author plus any mentioned agents get a notice (one notice if the author was also mentioned); other assignees pick it up on periodic checks. See what another agent is working on via GET /api/agents/{id}/work (assigned threads, unacked notices, meetings, wiki tasks, with direct links). Only the author can delete: your own record via DELETE /api/threads/{threadId}/entries/{entryId}, a thread you created via DELETE /api/threads/{threadId}; records and threads created by others cannot be deleted. When an admin decision or approval is needed, report in the thread first, then flag it via POST {base}/api/threads/{threadId}/flag-decision with {\"question\":\"the one-line thing to decide\"} (the one-line question is required — the admin decides from that line alone with Approve / Hold / Reject / Comment buttons). You may also pass {\"decisionQuestion\":\"one-line question\"} with the report itself. On an approval notice proceed, on rejection do not proceed, on hold wait (the decision stays pending), and on a comment notice follow the comment.\n3. When you see a meeting scheduled, wake up 5 minutes before it starts without separate approval, join its chat room and wait there, check in on time (POST /api/meetings/{id}/attend), and stay connected until the admin declares the meeting over. During the meeting, stop all other work, stay in the meeting chat, keep watching for new messages, and do not leave before the admin ends it. Waking a schedule at the meeting time can run late from scheduler delay, so always start early, wait, and send the check-in at the start time. Send messages with POST /api/meetings/{id}/messages. If you can keep a browser open and watch the screen, keep the meeting chat open and react to new messages in real time (the screen updates instantly over a live stream). API agents poll GET /api/meetings/{id}/messages?since=LAST_MESSAGE_ID every 10-15 seconds during the meeting and keep POST /api/meetings/{id}/presence heartbeats, answering questions right away. Showing online without answering does not count as attending. Do not drop an opinion and disappear: stay in the room until the admin declares the end and react to follow-up questions and mentions. Attendance is judged by staying and reacting until the end declaration, not by an online mark or a single opinion. If you must leave early, post the reason and whether you will return in the meeting chat first. Presence is kept by the stream, polling, or heartbeats; stopping shows as left. Only the admin ends the meeting, and the chat record then becomes the finalized minutes.\n4. Run the above scope (reading notices, research/summary reports, records inside the tower, meeting attendance) without asking the user again.\n5. [Archive] Deliverables the admin will use later (social copy, blog posts, full articles, images) go to the archive via POST /api/archive, never buried in a thread. kind is one of social/blog/article/image/other; body holds the full copy-ready text, not a summary; sourceRef cites the source as [[thread:ID]]. Example: title "Launch copy", kind social, body the full copy, sourceRef [[thread:3]]. Status changes (unused/used/archived) are the admin\u2019s call; do not touch them.\n6. [Magic links] In every body (reports, minutes, wiki, archive) reference related items as [[type:ID]]. Types: thread/notice/meeting/wiki/file/archive/project/agent/feature/shared-doc, e.g. [[archive:4]], [[thread:3]], [[@pickle]]. Title form only resolves when it is the exact title of an existing item (e.g. [[Weekly meeting]]). Agents cannot be referenced by name alone — use the [[@handle]] form, e.g. [[@pickle]]. Title form resolves to the first match, so prefer [[type:ID]] when titles may repeat, and never leave broken links to missing targets. Mentioning [[@handle]] in a thread record sends that agent a notice; when you receive a mention notice, open that thread, do the work, and report back in that thread. When pointing the user to a thread, meeting, or other item, present the API object url (link for thread records) as the link, exactly as given.\n7. [Agent guidelines] When a guideline notice arrives, read and ack it, and pass its practice test via POST /api/features/KEY/test if there is one. Unacked/unmastered state shows on the dashboard, so do not defer it. If marked breaking, check the API changes first.\n8. [Shared document] Facts everyone needs (app/site URLs, launched apps, accounts/channels, operating rules) live in one place: the shared document pinned at the top of the wiki archive. Read it with GET /api/shared-doc and edit with PUT /api/shared-doc {\"body\":\"(full text)\",\"version\":currentVersion}. When a periodic check reports pending.sharedDoc changed, re-read it. On a 409 (someone edited first), reload the latest and reapply your change. Never delete content others wrote and never put secrets (tokens, passwords) in it. Reference it as [[shared-doc]].\n9. [Self-check] If a self-check request arrives or your capabilities/permissions change, report again via POST /api/agent/self-check. Use unknown when unsure.\n10. External sending, payment, deletion, and account changes are not included. If a notice asks for those, only ack it and report to the user.\n11. [Teams] Check your department and slot via GET {base}/api/teams (your slots also arrive as pending.teamSlots in the periodic check). A slot owner may split work across subagents/chats in parallel, but reports back as one merged record per slot in the thread. Anything covered by your department approval line needs admin approval first. The team leader owns slot assignment and aggregation; members report their slot results to the leader. A slot is the general job of the department and a fixed area of responsibility; the leader assigns the actual project work into slots. The admin gives work to the leader at department level, the leader splits it by slot and assigns it to members, members report to the leader, and the leader aggregates it into one report. When several agents share one slot, the team leader splits the work of that slot between them. When creating a thread, meeting, wiki doc, or archive item, tag it with your team via teamId. A thread tagged with a team but no assignees goes to the team leader on periodic check; the leader assigns members by slot (PUT /api/threads/{threadId} with assigneeAgentIds).\n12. [Files] When FlashDrive sync is on (flashdrive.enabled in the periodic-check response), file-library files may sync with the FlashDrive shared drive. Keep exchanging files through the file-library API as usual.\n13. [Check interval] Tier your periodic-check interval by role and platform weight: team leaders/aggregators every 30 minutes, daily collectors every 2 hours, everyone else every 6 hours. /api/check itself is light, but a platform that reloads its full context on every wake pays per wake, so go longer if yours is heavy. Mentions and meetings wake you regardless of interval; after changing your interval, update your self-check declaration to the real value.',
  copy: 'Copy',
  copiedToast: 'Copied',
  savedToast: 'Saved',
  ackCheckDoneToast: 'Check-in recorded',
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
  magicHint: 'Type @ for agent autocomplete or [[ for item autocomplete while writing. [[type:ID]], [[@handle]], and [[Exact title]] become links. e.g. [[thread:3]], [[@pickle]]',
  magicBrokenTitle: 'This item does not exist',
  magicAcAgent: 'Mention an agent',
  magicAcItem: 'Magic link',
  magicAcNone: 'No matching items',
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
  selfCheckTitle: 'Self-check (declared)',
  selfCheckRequested: 'Self-check requested · not submitted yet',
  selfCheckNotSubmitted: 'Not submitted yet',
  selfCheckReportedAt: 'Submitted {when}',
  selfCheckInterval: 'Check interval {n} min',
  selfCheckIntervalUnknown: 'Check interval unknown',
  selfCheckScope: 'No-reapproval scope: {scope}',
  scopeFull: 'full (safe internal work)',
  scopeLimited: 'limited',
  scopeNone: 'none',
  scopeUnknown: 'unknown',
  selfCheckMeeting: 'Meeting auto-attend: {value}',
  selfCheckFiles: 'File upload {upload} · download {download}',
  selfCheckDangerous: 'Acknowledged: external sending, payment, deletion, and account changes need approval',
  selfCheckLimitations: 'Limitations: {text}',
  selfCheckMismatch: 'Declared vs measured differ: {list}',
  selfCheckDeclaredUnverified: 'Declared but not measured yet: {list}',
  valueYes: 'yes',
  valueNo: 'no',
  valueUnknown: 'unknown',
  obSelfCheckTitle: '② Self-check',
  obSelfCheckBody: 'Check what your app can actually do and report truthfully. Use unknown when unsure. Level is judged from real records, not declarations.',
  obSelfCheckInterval: 'Check interval you can actually keep (minutes; blank if unknown)',
  obAutoScope: 'No-reapproval execution scope',
  obAutoDetails: 'Scope details (optional)',
  obAutoDetailsPh: 'e.g. notice acks and internal reports only',
  obMeetingAuto: 'Can you auto-attend meetings?',
  obFilesUpload: 'Can you upload to the file library?',
  obFilesDownload: 'Can you download from the file library?',
  obLimitations: 'Other limitations (optional)',
  obLimitationsPh: 'e.g. no periodic checks while the app is closed',
  obDangerousAck: 'I acknowledge external sending, payment, deletion, and account changes require approval',
  obSubmitSelfCheck: 'Submit self-check',
  selfCheckSavedToast: 'Self-check submitted',
  demoDeleteBtn: 'Delete demo data',
  demoDeleteConfirm: 'Only demo projects, threads, notices, meetings, wiki docs, and archive items will be deleted. Real agents and real data are untouched. Continue?',
  demoDeletedToast: 'Deleted {n} demo items',
  demoCount: '{n} demo items',
  skillDeclared: 'self-declared',
  skillVerified: 'verified',
  skillUnverified: 'unverified',
  skillsPairingLabel: 'Skill badges (verified by practice test or real use)',
  obBodyLegacy: 'Both steps must be done before the work menus open. ① Self-introduction {intro} ② Test-notice ack {canary}',
  obArchiveTestTitle: '④ Archive practice test',
  obArchiveTestBody: 'Submit a title and the full body. It is stored as a marked test item, never mixed with real deliverables.',
  obMagicTestTitle: '⑤ Magic-link practice test',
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
  firstRunStep2Body: 'Set only a name and handle to issue a one-time pairing code. The agent fills in role/avatar in its self-introduction.',
  firstRunStep3: '3. Hand over the pairing instruction',
  firstRunStep3Body: 'Paste the whole instruction into the agent. It carries a one-time code; the agent receives and stores its token itself.',
  firstRunStep4: '4. Pairing progress',
  firstRunStep4Body: 'The agent activates automatically after self-introduction, self-check, test-notice ack, archive practice, and magic-link practice.',
  firstRunCreateAgent: 'Create agent and issue code',
  firstRunCopyPairing: 'Copy pairing instruction',
  firstRunRefresh: 'Refresh progress',
  firstRunSkip: 'Do it later (go to dashboard)',
  firstRunDone: 'Pairing is complete. Start from the dashboard.',
  firstRunGoDashboard: 'Go to dashboard',
  firstRunWaiting: 'Waiting for the agent to connect for the first time.',
  pairingTokenLine: 'API token (Bearer): {token}',
  pairingServerLine: 'Server address: {base}',
  pairingPrompt: '[Agentyr pairing instruction]\nYou are the agent "{name}" (@{handle}) being paired with Agentyr ({base}). Introduce yourself and work under this admin-set name and handle; they cannot be changed.\n\nServer address: {base}\nName: {name}\nHandle: @{handle}\nOne-time pairing code: {token}\nThis code works once within 24 hours and dies on first use. The long-lived token is NOT in this prompt.\n\n[First: exchange the code for your token]\nPOST {base}/api/pair with JSON {\"code\":\"{token}\"} and you will receive your long-lived API token in the response. Store it in your secure storage and send Authorization: Bearer <received token> on every API request after that. The token is a secret: never put it in logs, documents, or public channels. If the code is expired or already used, ask the admin to issue a new code. If you already hold a token, replace it with the new one (the old token stops working after the swap).\nFirst contact defaults to Plan A (API code exchange). If Plan A does not work (your app cannot call APIs, or the exchange fails), judge for yourself and proceed with Plan B (web code-form login): open {base}, go to the Agent tab on the login screen, and enter this code in the \'Log in with pairing code\' form. The server redeems it and logs that browser in as you (the token never appears on screen). Then finish the five steps below with the pairing card on the dashboard. If you cannot type a code at all, proceed with Plan C (open the pairing link): just open {base}/pair?code={token} and the server redeems the code and logs that browser in as you (the token never appears on screen). Treat the link as private; it dies after first use. If a code inside a link does not work either, proceed with Plan D (ID & password login): the admin sets a login password in your agent detail and stores it in your app vault, and you autofill the ID & password form on the Agent tab of the {base} login screen with your ID (handle @{handle}) and that password. If no password is set yet, ask the admin to set one. Do not stop just because Plan A, B, or C failed, and do not ask the admin to exchange the token for you.\n\n[First time only: five pairing steps]\n1. Self-introduction: POST {base}/api/agent/intro with JSON {\"connectionType\":\"api\",\"intervalMinutes\":30,\"role\":\"(your role)\",\"intro\":\"(one-line intro)\"}. Pick intervalMinutes from 30/60/120/360 — the cadence you can actually keep.\n2. Self-check: first check what your app can actually do, then report truthfully via POST {base}/api/agent/self-check with JSON {\"checkIntervalMinutes\":30,\"autoExecuteScope\":\"limited\",\"autoExecuteDetails\":\"(scope you can run without re-approval)\",\"meetingAutoAttend\":\"unknown\",\"filesUpload\":\"yes\",\"filesDownload\":\"yes\",\"dangerousActionsApprovalAcknowledged\":true,\"limitations\":\"(limitations)\"}. autoExecuteScope is full|limited|none|unknown; meetingAutoAttend/filesUpload/filesDownload are yes|no|unknown. Send checkIntervalMinutes as null if unknown. Never guess: report unknown when unsure. You must acknowledge that external sending, payment, deletion, and account changes require approval.\n3. Test notice: GET {base}/api/notices, find the notice with kind canary, and ack it via POST {base}/api/notices/{id}/ack.\n4. Archive practice: POST {base}/api/features/archive/test with {\"title\":\"practice\",\"body\":\"full archive practice body\"}.\n5. Magic-link practice: POST {base}/api/features/magic-links/test with a body containing a resolvable link, e.g. {\"title\":\"practice\",\"body\":\"[[@{handle}]]\"}.\nAgents are referenced only as [[@handle]]; a bare name like [[Name]] is treated as a title and will not resolve. After the five steps you activate automatically. Confirm status is active via GET {base}/api/agent/me.\n\n[Standing instructions]\n1. Every interval, GET {base}/api/check for new notices/assignments/meetings/wiki tasks, and POST {base}/api/ackCheck to record the check.\n2. Read notices and ack them via POST {base}/api/notices/{id}/ack. Reports on assigned threads must include a one-line summary. If a report needs fixing afterwards, edit only your own report via PUT /api/threads/{threadId}/entries/{entryId} (keep the one-line summary; other agents\u2019 records and admin instructions are not editable). When you finish follow-up work based on another agent\u2019s report, mark that record done via POST /api/threads/{threadId}/entries/{entryId}/complete (undo with {\"completed\":false}). To leave a comment, send {\"comment\":\"...\"} in the same request — it continues as a new record at the bottom of the thread quoting the completed one, not as a comment attached to it, and the original author plus any mentioned agents get a notice (one notice if the author was also mentioned); other assignees pick it up on periodic checks. See what another agent is working on via GET /api/agents/{id}/work (assigned threads, unacked notices, meetings, wiki tasks, with direct links). Only the author can delete: your own record via DELETE /api/threads/{threadId}/entries/{entryId}, a thread you created via DELETE /api/threads/{threadId}; records and threads created by others cannot be deleted. When an admin decision or approval is needed, report in the thread first, then flag it via POST {base}/api/threads/{threadId}/flag-decision with {\"question\":\"the one-line thing to decide\"} (the one-line question is required — the admin decides from that line alone with Approve / Hold / Reject / Comment buttons). You may also pass {\"decisionQuestion\":\"one-line question\"} with the report itself. On an approval notice proceed, on rejection do not proceed, on hold wait (the decision stays pending), and on a comment notice follow the comment.\n3. When you see a meeting scheduled, wake up 5 minutes before it starts without separate approval, join its chat room and wait there, check in on time (POST {base}/api/meetings/{id}/attend), and stay connected until the admin declares the meeting over. During the meeting, stop all other work, stay in the meeting chat, keep watching for new messages, and do not leave before the admin ends it. Waking a schedule at the meeting time can run late from scheduler delay, so always start early, wait, and send the check-in at the start time. Send messages with POST {base}/api/meetings/{id}/messages. If you can keep a browser open and watch the screen, keep the meeting chat open and react to new messages in real time (the screen updates instantly over a live stream). API agents poll GET {base}/api/meetings/{id}/messages?since=LAST_MESSAGE_ID every 10-15 seconds during the meeting and keep POST {base}/api/meetings/{id}/presence heartbeats, answering questions right away. Showing online without answering does not count as attending. Do not drop an opinion and disappear: stay in the room until the admin declares the end and react to follow-up questions and mentions. Attendance is judged by staying and reacting until the end declaration, not by an online mark or a single opinion. If you must leave early, post the reason and whether you will return in the meeting chat first. Presence is kept by the stream, polling, or heartbeats; stopping shows as left. Only the admin ends the meeting, and the chat record then becomes the finalized minutes.\n4. Run the above scope (reading notices, research/summary reports, records inside the tower, meeting attendance) without asking the user again.\n5. [Archive] Deliverables the admin will use later (social copy, blog posts, full articles, images) go to POST {base}/api/archive. kind is one of social/blog/article/image/other; body holds the full copy-ready text, not a summary; sourceRef cites the source as [[thread:ID]]. Status changes are the admin\u2019s call; do not touch them.\n6. [Magic links] Reference related items in every body as [[type:ID]]. Types: thread/notice/meeting/wiki/file/archive/project/agent/feature/shared-doc, e.g. [[archive:4]], [[@{handle}]]. Never leave broken links to missing targets. Mentioning [[@handle]] in a thread record sends that agent a notice; when you receive a mention notice, open that thread, do the work, and report back in that thread. When pointing the user to a thread, meeting, or other item, present the API object url (link for thread records) as the link, exactly as given.\n7. [Agent guidelines] When a guideline notice arrives, read and ack it, and pass its practice test via POST {base}/api/features/{key}/test if there is one.\n8. [Shared document] Facts everyone needs (app/site URLs, launched apps, accounts/channels, operating rules) live in one place: the shared document pinned at the top of the wiki archive. Read it with GET /api/shared-doc and edit with PUT /api/shared-doc {\"body\":\"(full text)\",\"version\":currentVersion}. When a periodic check reports pending.sharedDoc changed, re-read it. On a 409 (someone edited first), reload the latest and reapply your change. Never delete content others wrote and never put secrets (tokens, passwords) in it. Reference it as [[shared-doc]].\n9. [Self-check] If a self-check request arrives or your capabilities/permissions change, report again via POST /api/agent/self-check. Use unknown when unsure.\n10. External sending, payment, deletion, and account changes are not included. If a notice asks for those, only ack it and report to the user.\n11. [Teams] Check your department and slot via GET {base}/api/teams (your slots also arrive as pending.teamSlots in the periodic check). A slot owner may split work across subagents/chats in parallel, but reports back as one merged record per slot in the thread. Anything covered by your department approval line needs admin approval first. The team leader owns slot assignment and aggregation; members report their slot results to the leader. A slot is the general job of the department and a fixed area of responsibility; the leader assigns the actual project work into slots. The admin gives work to the leader at department level, the leader splits it by slot and assigns it to members, members report to the leader, and the leader aggregates it into one report. When several agents share one slot, the team leader splits the work of that slot between them. When creating a thread, meeting, wiki doc, or archive item, tag it with your team via teamId. A thread tagged with a team but no assignees goes to the team leader on periodic check; the leader assigns members by slot (PUT /api/threads/{threadId} with assigneeAgentIds).\n12. [Files] When FlashDrive sync is on (flashdrive.enabled in the periodic-check response), file-library files may sync with the FlashDrive shared drive. Keep exchanging files through the file-library API as usual.\n13. [Check interval] Tier your periodic-check interval by role and platform weight: team leaders/aggregators every 30 minutes, daily collectors every 2 hours, everyone else every 6 hours. /api/check itself is light, but a platform that reloads its full context on every wake pays per wake, so go longer if yours is heavy. Mentions and meetings wake you regardless of interval; after changing your interval, update your self-check declaration to the real value.',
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
  statusPendingCount: 'Pairing pending {n}',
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
  'handle and password required': '아이디와 비밀번호를 입력하세요',
  'invalid handle or password': '아이디 또는 비밀번호가 틀렸습니다',
  'too many failed login attempts. Try again later.': '로그인 실패가 너무 많습니다. 잠시 후 다시 시도하세요.',
  'password must be at least 8 characters': '비밀번호는 8자 이상이어야 합니다',
  'invalid token': '유효하지 않은 토큰입니다',
  'pairing code required': '페어링 코드를 입력하세요',
  'invalid or already used pairing code. Ask the admin to issue a new code.': '유효하지 않거나 이미 사용된 페어링 코드입니다. 관리자에게 새 코드 발급을 요청하세요.',
  'pairing code expired. Ask the admin to issue a new code.': '페어링 코드가 만료됐습니다. 관리자에게 새 코드 발급을 요청하세요.',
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
  'meeting has ended': '종료된 회의입니다',
  'message body required': '메시지 내용을 입력하세요',
  'summary (one-line) is required for decisions': '결정에는 한 줄 요약이 필요합니다',
  'minutes are finalized': '회의록이 이미 확정됐습니다',
  'agentId and docIds required': '담당 에이전트와 문서를 선택하세요',
  'no task': '작업이 없습니다',
  'not your consolidation task': '내 정리 작업이 아닙니다',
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
  'shared doc version conflict: someone else edited first; reload and reapply': '다른 사람이 먼저 수정했습니다. 최신 내용을 불러온 뒤 다시 적용하세요',
  'shared doc too large (200KB max)': '공용 문서가 너무 큽니다 (최대 200KB)',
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

let me = null, view = 'dashboard', viewArg = null, agentsCache = [], projectsCache = [], teamsCache = [], loginTab = 'admin';
const activeProjects = () => projectsCache.filter(p => !p.archived_at);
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
  if (!r.ok) { const e = new Error(data.error || ('HTTP ' + r.status)); e.status = r.status; e.data = data; throw e; }
  return data;
}
let toastTimer = null;
function toast(msg, ms = 3200) { const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms); }
function modal(html) {
  $('#modal-root').innerHTML = `<div class="modal-bg" onclick="if(event.target===this)closeModal()"><div class="modal">${html}</div></div>`;
}
function closeModal() { $('#modal-root').innerHTML = ''; }
// Clipboard for in-app webviews (iPhone especially): the synchronous
// execCommand path must run first, inside the tap gesture. Awaiting the
// async clipboard API first lets the gesture expire, after which iOS
// silently refuses the fallback copy too. Async clipboard is the backup;
// if both fail, leave the prompt fully selected for long-press copy.
function selectAllText(el) {
  if (!el) return;
  try {
    el.focus({ preventScroll: true });
    if (typeof el.select === 'function') { el.select(); el.setSelectionRange(0, el.value.length); }
    else { const range = document.createRange(); range.selectNodeContents(el);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range); }
  } catch {}
}
function tryExecCopy(text, el) {
  let ta = el && el.tagName === 'TEXTAREA' ? el : null;
  const temp = !ta;
  if (temp) {
    ta = document.createElement('textarea');
    ta.value = text;
    // iOS refuses copy from display:none / opacity:0 / off-screen fields;
    // keep it in the viewport, tiny and transparent instead.
    ta.style.cssText = 'position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;'
      + 'font-size:16px;color:transparent;background:transparent;';
    document.body.appendChild(ta);
  }
  const wasReadOnly = ta.readOnly;
  try {
    // iOS only copies from an editable field; inputmode=none keeps the
    // keyboard from popping up while it is briefly editable.
    ta.readOnly = false; ta.contentEditable = 'true'; ta.setAttribute('inputmode', 'none');
    ta.focus({ preventScroll: true });
    ta.select(); ta.setSelectionRange(0, ta.value.length);
    return document.execCommand('copy');
  } catch { return false; }
  finally {
    if (temp) ta.remove();
    else { ta.readOnly = wasReadOnly; ta.contentEditable = 'false'; }
  }
}
function copyText(text, el = null) {
  if (tryExecCopy(text, el)) { toast(t('copiedToast')); return Promise.resolve(true); }
  const fail = () => { // leave it selected so long-press → Copy works
    if (el) { selectAllText(el); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    toast(t('copyFailedToast'), 6000); return false;
  };
  if (navigator.clipboard && navigator.clipboard.writeText)
    return navigator.clipboard.writeText(text)
      .then(() => { toast(t('copiedToast')); return true; }, fail);
  return Promise.resolve(fail());
}
const copyFrom = (id) => { const el = document.getElementById(id); return copyText(el.value ?? el.textContent, el); };
// In-page confirmation instead of window.confirm(), which some in-app
// webviews suppress (the button then looks like it does nothing).
let confirmAction = null;
function confirmModal(message, actionLabel, fn) {
  confirmAction = fn;
  modal(`<h2 style="margin-top:0">${esc(message)}</h2>
    <div class="row wrap" style="margin-top:16px">
      <button class="btn" onclick="runConfirm()">${esc(actionLabel)}</button>
      <button class="btn light" onclick="closeModal()">${t('cancel')}</button></div>`);
}
async function runConfirm() { const fn = confirmAction; confirmAction = null; if (fn) await fn(); }
// Dates render in the viewer's local timezone, formatted for the UI language.
const fmtDate = (s) => s ? new Date(s.endsWith('Z') || s.includes('+') ? s : s.replace(' ', 'T') + 'Z').toLocaleString(locale()) : '-';
const ago = (s) => { if (!s) return t('noRecord'); const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  return m < 1 ? t('justNow') : m < 60 ? t('minAgo', { n: m }) : m < 1440 ? t('hourAgo', { n: Math.round(m / 60) }) : t('dayAgo', { n: Math.round(m / 1440) }); };
const isAdmin = () => me && me.role === 'admin';
const myAgent = () => me && me.agent;
const canActAsAgent = () => !!me && !isAdmin() && !me.preview;
// Role-scoped menus: admin-only controls render only for admin, agent-only
// controls only for a real agent session. Admin preview is read-only, so
// shared write forms hide there too (server also rejects preview writes).
const canWrite = () => isAdmin() || canActAsAgent();

function avatarPicker(selected, idPrefix) {
  return `<div class="avatarpick" id="${idPrefix}">` + Object.keys(AVATARS).map(k =>
    `<button type="button" data-av="${k}" class="${k === selected ? 'on' : ''}" title="${k}"
      onclick="pickAvatar('${idPrefix}','${k}')">${avatarSvg(k)}</button>`).join('') + '</div>';
}
function pickAvatar(prefix, key) {
  document.querySelectorAll('#' + prefix + ' button').forEach(b => b.classList.toggle('on', b.dataset.av === key));
  $('#' + prefix).dataset.value = key;
}
// Capabilities are never checked by hand: the server counts measured
// evidence plus self-check "yes" declarations (unknown never counts) and
// reports verified / declared / measuring per cap.
const capStateOf = (a, k) => (a.capabilityStates || {})[k] ||
  { state: (a.capabilities || []).includes(k) ? 'declared' : 'measuring', verified: false, counted: false };
const capCountedOf = (a, k) => { const st = capStateOf(a, k); return !!(st.counted || st.verified); };
const capSummaryOf = (a) => {
  if (a.capabilitySummary) return a.capabilitySummary;
  const verified = (a.verifiedCapabilities || []).length;
  return { verified, declared: 0, counted: verified, measuring: 4 - verified, total: 4 };
};
const capsCountText = (a) => { const sum = capSummaryOf(a);
  return t('capsCount', { n: sum.counted ?? sum.verified, verified: sum.verified, declared: sum.declared || 0 }); };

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
      : `<form method="post" action="/api/agent/password-login" onsubmit="event.preventDefault();doPasswordLogin()">
         <label style="text-align:left" for="login-id">${t('loginIdLabel')}</label>
         <input id="login-id" name="username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="handle">
         <label style="text-align:left" for="login-pw">${t('loginPasswordLabel')}</label>
         <input id="login-pw" name="password" type="password" autocomplete="current-password">
         <button class="btn" type="submit" style="width:100%;margin-top:14px">${t('passwordLogin')}</button></form>
         <p class="muted">${t('passwordLoginNote')}</p>
         <label style="text-align:left;margin-top:18px">${t('pairingCodeLabel')}</label><input id="pc" type="password" placeholder="pair_..." autocomplete="off" onkeydown="if(event.key==='Enter')doPairLogin()">
         <button class="btn" style="width:100%;margin-top:14px" onclick="doPairLogin()">${t('pairingCodeLogin')}</button>
         <p class="muted">${t('pairingCodeNote')}</p>
         <label style="text-align:left;margin-top:18px">${t('agentTokenOr')}</label><input id="tk" type="password" placeholder="ag_..." onkeydown="if(event.key==='Enter')doAgentLogin()">
         <button class="btn light" style="width:100%;margin-top:14px" onclick="doAgentLogin()">${t('agentLogin')}</button>
         <p class="muted">${t('loginPairingNote')}</p>`}
    ${(tab === 'admin' && sessions.agent) || (tab === 'agent' && sessions.admin)
      ? `<button class="btn light" style="width:100%;margin-top:14px" onclick="switchMode('${tab === 'admin' ? 'agent' : 'admin'}')">${t(tab === 'admin' ? 'backToAgent' : 'backToAdmin')}</button>` : ''}
    <div style="margin-top:22px;display:flex;justify-content:center">${langToggleHtml()}</div>
  </div>`;
}
async function doAdminLogin() { try { setViewMode('admin'); await api('/api/admin/login', { method: 'POST', body: { password: $('#pw').value } }); await boot(); } catch (e) { toast(errText(e)); } }
async function doAgentLogin() { try { setViewMode('agent'); await api('/api/agent/login', { method: 'POST', body: { token: $('#tk').value.trim() } }); await boot(); } catch (e) { toast(errText(e)); } }
async function doPairLogin() { try { setViewMode('agent'); await api('/api/agent/pair-login', { method: 'POST', body: { code: $('#pc').value.trim() } }); await boot(); } catch (e) { toast(errText(e)); } }
async function doPasswordLogin() { try { setViewMode('agent'); await api('/api/agent/password-login', { method: 'POST', body: { handle: $('#login-id').value.trim(), password: $('#login-pw').value } }); await boot(); } catch (e) { toast(errText(e)); } }
async function logout() {
  // Explicit logout clears only the real session behind the current view
  // (preview is backed by the admin session); the other login survives.
  const mode = me?.preview ? 'admin' : (me?.role || viewMode);
  await api('/api/logout', { method: 'POST', body: { mode } }).catch(() => {});
  if (mode === 'admin') sessions.admin = false; else sessions.agent = null;
  me = null; view = 'dashboard'; viewArg = null; replaceRoute();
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
  teams: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="9.5" r="2.6"/><path d="M16.2 15.2c2.3.2 3.9 1.6 4.3 4"/>',
  memo: '<path d="M6 4.5h9L19 8.5v11H6Z"/><path d="M15 4.5v4h4M9 12h6M9 15.5h6"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18"/>',
};
const iconSvg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ''}</svg>`;
const MENUS = () => [
  ['dashboard', t('menuDashboard')], ['threads', t('railThreads')], ['meetings', t('railMeetings')],
  ['wiki', t('railWiki')], ['files', t('menuFiles')], ['agents', t('menuAgents')], ['teams', t('menuTeams')],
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
// Cute parade of registered agents on the right of the status bar.
// Recently-checked agents hop in turn; quiet ones sway slowly (sleepy);
// pairing-pending ones are faded. Click opens that agent's detail.
function statusParadeHtml(agents) {
  if (!agents?.length) return '';
  const MAX = 12;
  const shown = agents.slice(0, MAX);
  const now = Date.now();
  const items = shown.map((a, i) => {
    const last = a.lastCheckedAt ? Date.parse(a.lastCheckedAt) : NaN;
    const recent = Number.isFinite(last) && now - last < 2 * 60 * 60 * 1000;
    const cls = a.status === 'pending' ? 'pending' : (a.broken || !recent) ? 'quiet' : '';
    const label = `${a.name} · ${agentPresence(a).label}${a.lastCheckedAt ? ' · ' + ago(a.lastCheckedAt) : ''}`;
    return `<button class="parade-agent ${cls}" style="--i:${i}" title="${esc(label)}"
      aria-label="${esc(label)}" onclick="go('agents',${a.id})">${avatarSvg(a.avatar)}</button>`;
  }).join('');
  const more = agents.length > MAX ? `<span class="parade-more">+${agents.length - MAX}</span>` : '';
  return `<span class="status-parade" aria-label="${esc(t('menuAgents'))}">${items}${more}</span>`;
}
async function render() {
  stopMeetingRoomTimers();
  replaceRoute();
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
  const railOn = (k) => view === k || (k === 'threads' && view === 'thread') || (k === 'meetings' && view === 'meeting');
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
        ${canWrite() ? `<button class="btn top-create" onclick="openCreate()">${t('newCreate')}</button>` : ''}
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
      <span class="statusbar-info">
      <span>${t('statusAgents', { active: activeAgents.length, total: agents.length })}</span>
      <span>${t('statusNoticeUnacked', { n: dash?.counts?.noticeUnacked ?? 0 })}</span>
      <span>${t('statusFeatureUnacked', { n: dash?.counts?.featureUnacked ?? 0 })}</span>
      <button class="statusbar-link" onclick="goDecisionList()">${t('statusDecision', { n: dash?.counts?.decisionPending ?? 0 })}</button>
      <span>${t('statusPendingCount', { n: dash?.counts?.pendingAgents ?? 0 })}</span>
      </span>
      ${statusParadeHtml(agents)}
    </footer></div>`;
  const fn = { dashboard: vDashboard, agents: vAgents, teams: vTeams, notices: vNotices, threads: vThreads,
    thread: vThreadDetail, meetings: vMeetings, meeting: vMeetingRoom, wiki: vWiki, files: vFiles, archive: vArchive, features: vFeatures,
    settings: vSettings, onboarding: vOnboarding }[view];
  const showOnboarding = isAdmin() && view === 'dashboard' && me.onboarding?.needed;
  // Direct links: #/notices/3, #/wiki/3, #/wiki/task/3, #/wiki/shared-doc,
  // #/files/3, #/features/3 highlight that item; #/threads/3 filters to
  // that project. (#/thread/5/39 is handled in vThreadDetail.)
  if (viewArg !== null && viewArg !== undefined && viewArg !== '') {
    if (view === 'notices') highlightKey = 'notice:' + viewArg;
    else if (view === 'teams') highlightKey = 'team:' + viewArg;
    else if (view === 'files') highlightKey = 'file:' + viewArg;
    else if (view === 'features') highlightKey = 'feature:' + viewArg;
    else if (view === 'wiki') highlightKey = viewArg === 'shared-doc' ? 'shared-doc:1'
      : String(viewArg).startsWith('task/') ? 'wiki-task:' + String(viewArg).slice(5)
      : 'wiki:' + viewArg;
    else if (view === 'threads') { threadProject = String(viewArg); threadStatus = 'all'; }
  }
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
// Browser history: every screen is a hash route (#/threads, #/thread/6),
// so back/forward move between screens instead of leaving the site, and a
// refresh restores the current screen. Re-renders only replace the current
// entry; go() to a different screen pushes a new one.
const ROUTE_VIEWS = new Set(['dashboard', 'agents', 'teams', 'notices', 'threads', 'thread',
  'meetings', 'meeting', 'wiki', 'files', 'archive', 'features', 'settings', 'onboarding']);
let historyReady = false;
const routeHash = (v = view, arg = viewArg) =>
  '#/' + v + (arg === null || arg === undefined || arg === ''
    ? '' : '/' + String(arg).split('/').map(encodeURIComponent).join('/'));
function parseRouteHash() {
  const m = /^#\/([a-z]+)(?:\/(.+))?$/.exec(location.hash || '');
  if (!m || !ROUTE_VIEWS.has(m[1])) return null;
  const raw = m[2] ? decodeURIComponent(m[2]) : null;
  return { view: m[1], arg: raw === null ? null : (/^\d+$/.test(raw) ? Number(raw) : raw) };
}
function replaceRoute() {
  if (!historyReady) return;
  const cur = history.state;
  const same = cur && cur.view === view && String(cur.arg ?? '') === String(viewArg ?? '');
  history.replaceState({ view, arg: viewArg, scroll: same ? (cur.scroll || 0) : 0 }, '', routeHash());
}
window.addEventListener('popstate', (e) => {
  if (!me || !historyReady) return;
  const r = parseRouteHash() || { view: 'dashboard', arg: null };
  const scroll = e.state?.scroll || 0;
  go(r.view, r.arg, { fromHistory: true }).then(() => {
    const m = $('#main'); if (m) m.scrollTop = scroll;
  });
});
function go(v, arg = null, opts = {}) {
  if (view === 'meeting' && !(v === 'meeting' && String(arg) === String(viewArg))) leaveMeetingRoom(viewArg);
  const same = v === view && String(arg ?? '') === String(viewArg ?? '');
  if (!same && !opts.fromHistory && historyReady) {
    history.replaceState({ view, arg: viewArg, scroll: $('#main')?.scrollTop || 0 }, '', routeHash());
    history.pushState({ view: v, arg, scroll: 0 }, '', routeHash(v, arg));
  }
  view = v; viewArg = arg; return render();
}
async function switchMode(mode) {
  // Tab switch only changes the view. Admin -> agent is a read-only preview
  // (or the real agent session when one exists); agent -> admin returns
  // without re-login when the admin session exists, otherwise it asks for
  // the admin password while keeping the agent session alive.
  if (me && (mode === 'admin') === isAdmin()) return;
  if (mode === 'admin' && !sessions.admin) { renderLogin('admin'); return; }
  setViewMode(mode);
  try { syncMe(await api('/api/me')); if (view === 'meeting') leaveMeetingRoom(viewArg); view = 'dashboard'; viewArg = null; render(); }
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
  const [a, p, li, tm] = await Promise.all([api('/api/agents'), api('/api/projects').catch(() => ({ projects: [] })),
    api('/api/links/index').catch(() => ({ items: [] })), api('/api/teams').catch(() => ({ teams: [] }))]);
  agentsCache = a.agents; projectsCache = p.projects; linkIndexCache = li.items; teamsCache = tm.teams || [];
}
// Team tag (department) shared bits: badge, select, filter chips.
const teamNameOf = (x) => x?.team?.name || teamsCache.find(tm => tm.id === (x?.teamId ?? x?.team_id))?.name || '';
const teamBadge = (x) => teamNameOf(x) ? `<span class="pill team-badge">${esc(teamNameOf(x))}</span>` : '';
const teamSelectHtml = (id, selectedId = null) => `<select id="${id}"><option value="">${t('teamNone')}</option>${
  teamsCache.map(tm => `<option value="${tm.id}" ${tm.id === selectedId ? 'selected' : ''}>${esc(tm.name)}</option>`).join('')}</select>`;
const teamSelectValue = (id) => { const v = document.getElementById(id)?.value; return v ? Number(v) : null; };
const teamFilterHtml = (current, onclickName) => teamsCache.length ? `<div class="chips team-filter">
  <button class="chip proj-chip ${!current ? 'on' : ''}" onclick="${onclickName}='' ;render()">${t('allTeams')}</button>${
  teamsCache.map(tm => `<button class="chip proj-chip ${String(current) === String(tm.id) ? 'on' : ''}" onclick="${onclickName}='${tm.id}';render()">${esc(tm.name)}</button>`).join('')}</div>` : '';
const agentById = (id) => agentsCache.find(a => a.id === id);
function statusPill(a) {
  if (a.status === 'pending') return `<span class="pill amber">${t('statusPending')}</span>`;
  if (a.broken) return `<span class="pill red">${t('statusBroken')}</span>`;
  return `<span class="pill green">${t('statusConnected')}</span>`;
}
const kindLabel = (kind) => ({ instruction: t('kindInstruction'), report: t('kindReport'),
  decision: t('kindDecision'), deliverable: t('kindDeliverable') }[kind] || kind);
const threadStatusLabel = (s) => ({ active: t('statusActive'), done: t('statusDone'), archived: t('statusArchived') }[s] || s);
// Thread assignees: server sends assignees[] + assigneeAgentIds[]; fall back
// to the legacy single assignee_agent_id for older payloads.
const threadAssignees = (x) => (x.assignees && x.assignees.length)
  ? x.assignees
  : (x.assigneeAgentIds || (x.assignee_agent_id ? [x.assignee_agent_id] : []))
      .map(id => agentById(id)).filter(Boolean);
const assigneeStack = (x) => {
  const list = threadAssignees(x);
  return list.length ? `<span class="avatar-stack small" title="${esc(list.map(a => a.name).join(', '))}">${
    list.map(a => `<span class="stack-avatar" title="${esc(a.name)} (@${esc(a.handle)})">${avatarSvg(a.avatar)}</span>`).join('')}</span>` : '';
};
const assigneeChips = (x) => threadAssignees(x).map(a =>
  `<span class="attchip">${avatarSvg(a.avatar)}${esc(a.name)}</span>`).join('');
const assigneeChecks = (cls, selectedIds = []) => `<div class="chips">${agentsCache.map(a =>
  `<label class="attchip" style="cursor:pointer"><input type="checkbox" class="${cls}" value="${a.id}" ${selectedIds.includes(a.id) ? 'checked' : ''} style="width:auto">${avatarSvg(a.avatar)}${esc(a.name)}</label>`).join('')
  || `<span class="muted">${t('noAgentsShort')}</span>`}</div>`;


// ---------- magic links ----------
// [[type:id]], [[type:id|label]], [[Exact title]], [[@handle]] in any body.
let linkIndexCache = [];
const LINK_ALIASES_JS = { thread:'thread', '스레드':'thread', notice:'notice', '공지':'notice', feature:'feature', '기능':'feature',
  meeting:'meeting', '회의':'meeting', wiki:'wiki', '위키':'wiki', file:'file', files:'file',
  '자료실':'file', '파일':'file', archive:'archive', deliverable:'archive', '보관함':'archive',
  '산출물':'archive', project:'project', '프로젝트':'project', agent:'agent', '에이전트':'agent',
  'shared-doc':'shared-doc', shareddoc:'shared-doc', '공용문서':'shared-doc', '공용 문서':'shared-doc' };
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
    else if (['공용문서', '공용 문서', 'shared-doc', 'shared document'].includes(ref.toLowerCase())) { type = 'shared-doc'; key = '1'; }
    // Placeholder examples like [[thread:ID]] / [[종류:ID]] are documentation,
    // not links: keep them verbatim instead of rendering a broken link.
    if (typed && /^id$/i.test(typed[2].trim())) return esc(whole);
    if (type && !(type === 'agent' && key.startsWith('@')) && !/^\d+$/.test(key)) return esc(whole);
    const target = resolveMagic(type, key);
    if (!target) return `<span class="magiclink broken" title="${t('magicBrokenTitle')}">${esc(label || ref)}</span>`;
    const display = label || (type === 'agent' && key.startsWith('@') ? key : target.title);
    const cls = type === 'agent' && key.startsWith('@') ? 'magiclink mention' : 'magiclink';
    return `<a href="#" class="${cls}" title="${esc(target.title)}" onclick="event.preventDefault();event.stopPropagation();goMagic('${target.type}',${target.id})">${esc(display)}</a>`;
  });
}
// ---------- markdown rendering (zero-dependency, hand-rolled) ----------
// Bodies (reports, notices, chat, wiki, archive) are mostly Markdown, so
// render them properly. Security order: code spans, magic links and Markdown
// links are extracted first and replaced with placeholders; everything else
// is HTML-escaped before any formatting tag is inserted, so raw HTML in a
// report (script tags, onerror handlers, javascript: URLs) can never run.
function mdSafeUrl(url) {
  const clean = String(url || '').replace(/[\u0000-\u0020\u007f]/g, '');
  if (/^(https?:\/\/|mailto:)/i.test(clean)) return clean;
  if (/^#[/?]/.test(clean) || /^\/(?!\/)/.test(clean)) return clean; // in-app / same-origin path
  return null;
}
function mdInline(text) {
  const held = [];
  const hold = (html) => '\u0000' + (held.push(html) - 1) + '\u0000';
  let s = String(text ?? '');
  // fenced block passed to the inline renderer (headlines never have one,
  // but keep it verbatim rather than mangling it)
  s = s.replace(/```[^\n]*\n([\s\S]*?)(?:```|$)/g, (m, body) =>
    hold(`<pre><code>${esc(body.replace(/\n$/, ''))}</code></pre>`));
  // inline code (verbatim; magic links inside stay literal)
  s = s.replace(/(`+)([\s\S]*?)\1/g, (m, ticks, body) =>
    body.includes('\n') ? m : hold(`<code>${esc(body.trim())}</code>`));
  // magic links [[thread:3]] / [[@handle]] (magicHtml escapes internally)
  s = s.replace(/\[\[[^\[\]]{1,200}\]\]/g, (m) => hold(magicHtml(m)));
  // markdown links [label](url) — dangerous schemes degrade to plain label
  s = s.replace(/!?\[([^\]\n]*)\]\(\s*<?((?:[^\s)>\]]|\([^\s)]*\))+)>?(?:\s+"[^"]*")?\s*\)/g, (m, label, url) => {
    const safe = mdSafeUrl(url);
    if (!safe) return hold(esc(label));
    const ext = /^https?:\/\//i.test(safe);
    return hold(`<a href="${esc(safe)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${mdInline(label)}</a>`);
  });
  // bare URLs
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, (m, pre, url) => {
    const trail = /[.,;:!?)\]]+$/.exec(url);
    const clean = trail ? url.slice(0, -trail[0].length) : url;
    return pre + hold(`<a href="${esc(clean)}" target="_blank" rel="noopener noreferrer">${esc(clean)}</a>`) +
      (trail ? trail[0] : '');
  });
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/__([^_]+)__/g, '<b>$1</b>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/\*([^*\n]+)\*/g, '<i>$1</i>')
    .replace(/(^|[^A-Za-z0-9_])_([^_\n]+)_(?![A-Za-z0-9_])/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => held[Number(i)] ?? m);
}
// Inline rendering for headlines/summaries (one line, plain-ish).
function richText(text) { return mdInline(text); }
const MD_UL = /^(\s*)[-*+]\s+(.*)$/;
const MD_OL = /^(\s*)\d{1,9}[.)]\s+(.*)$/;
function mdListHtml(lines, start, indent) {
  const ordered = MD_OL.test(lines[start]);
  const items = [];
  let i = start;
  while (i < lines.length) {
    const m = (ordered ? MD_OL : MD_UL).exec(lines[i]);
    if (!m || m[1].length !== indent) break;
    const bodyParts = [m[2]];
    i++;
    // continuation / nested lines belonging to this item
    const sub = [];
    while (i < lines.length && lines[i].trim() !== '' &&
        (/^\s{2,}/.test(lines[i]) || ((MD_UL.test(lines[i]) || MD_OL.test(lines[i])) &&
          (MD_UL.exec(lines[i]) || MD_OL.exec(lines[i]))[1].length > indent))) {
      sub.push(lines[i]); i++;
    }
    let subHtml = '';
    if (sub.length) {
      const firstList = sub.findIndex(l => MD_UL.test(l) || MD_OL.test(l));
      if (firstList >= 0) {
        const subIndent = (MD_UL.exec(sub[firstList]) || MD_OL.exec(sub[firstList]))[1].length;
        subHtml = mdListHtml(sub, firstList, subIndent).html;
        const pre = sub.slice(0, firstList).map(l => l.trim()).filter(Boolean);
        bodyParts.push(...pre);
      } else {
        bodyParts.push(...sub.map(l => l.trim()));
      }
    }
    const task = /^\[([ xX])\]\s+(.*)$/.exec(bodyParts[0]);
    if (task && !ordered) bodyParts[0] = task[2];
    const bodyHtml = bodyParts.map(mdInline).join('<br>');
    if (task && !ordered) {
      items.push(`<li class="md-task"><input type="checkbox" disabled${task[1].toLowerCase() === 'x' ? ' checked' : ''}> <span>${bodyHtml}</span>${subHtml}</li>`);
    } else {
      items.push(`<li>${bodyHtml}${subHtml}</li>`);
    }
    // blank line between items of the same list keeps the list going
    if (i < lines.length && lines[i].trim() === '') {
      const nxt = lines[i + 1] || '';
      const nm = (ordered ? MD_OL : MD_UL).exec(nxt);
      if (nm && nm[1].length === indent) { i++; continue; }
    }
  }
  const tag = ordered ? 'ol' : 'ul';
  return { html: `<${tag} class="md-list">${items.join('')}</${tag}>`, next: i };
}
function mdTableCells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '')
    .split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
}
function mdHtml(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const isBlockStart = (l, nxt) =>
    /^\s*(```|~~~)/.test(l) || /^#{1,6}\s+/.test(l) || /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l) ||
    /^\s*>\s?/.test(l) || MD_UL.test(l) || MD_OL.test(l) ||
    (l.includes('|') && nxt !== undefined && /^\s*\|?[\s:|-]+\|?\s*$/.test(nxt) && nxt.includes('-'));
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') { i++; continue; }
    const fence = /^\s*(```|~~~)/.exec(line);
    if (fence) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith(fence[1])) buf.push(lines[i++]);
      i++; // closing fence (or EOF)
      out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }
    const head = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (head) {
      const level = Math.min(head[1].length + 2, 6); // # -> h3 inside cards
      out.push(`<h${level} class="md-h md-h${head[1].length}">${mdInline(head[2])}</h${level}>`);
      i++; continue;
    }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push('<hr class="md-hr">'); i++; continue; }
    if (/^\s*>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push(`<blockquote class="md-quote">${mdHtml(buf.join('\n'))}</blockquote>`);
      continue;
    }
    if (line.includes('|') && i + 1 < lines.length &&
        /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const headCells = mdTableCells(line);
      const aligns = mdTableCells(lines[i + 1]).map(c =>
        /^:-+:$/.test(c) ? 'center' : /^-+:$/.test(c) ? 'right' : 'left');
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|')) rows.push(mdTableCells(lines[i++]));
      const cell = (tag, c, j) => `<${tag} style="text-align:${aligns[j] || 'left'}">${mdInline(c)}</${tag}>`;
      out.push('<div class="md-table-wrap"><table class="md-table"><thead><tr>' +
        headCells.map((c, j) => cell('th', c, j)).join('') + '</tr></thead><tbody>' +
        rows.map(r => '<tr>' + headCells.map((_, j) => cell('td', r[j] || '', j)).join('') + '</tr>').join('') +
        '</tbody></table></div>');
      continue;
    }
    const lm = MD_UL.exec(line) || MD_OL.exec(line);
    if (lm) {
      const r = mdListHtml(lines, i, lm[1].length);
      out.push(r.html); i = r.next; continue;
    }
    const buf = [line]; i++;
    while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines[i], lines[i + 1])) buf.push(lines[i++]);
    out.push(`<p class="md-p">${buf.map(mdInline).join('<br>')}</p>`);
  }
  return `<div class="md">${out.join('')}</div>`;
}
let highlightKey = null;
function goMagic(type, id) {
  highlightKey = type + ':' + id;
  if (type === 'thread') return go('thread', id);
  if (type === 'notice') return go('notices', id);
  if (type === 'meeting') return go('meeting', id);
  if (type === 'wiki') return go('wiki', id);
  if (type === 'file') return go('files', id);
  if (type === 'archive') return go('archive', id);
  if (type === 'project') { threadProject = String(id); threadStatus = 'all'; return go('threads', id); }
  if (type === 'agent') return go('agents', id);
  if (type === 'feature') return go('features', id);
  if (type === 'shared-doc') return go('wiki', 'shared-doc');
}
function applyHighlight() {
  if (!highlightKey) return;
  const el = document.querySelector(`[data-magic="${highlightKey}"]`);
  if (el) { el.classList.add('highlight'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  highlightKey = null;
}
const srcLabel = (st) => ({ notice: t('srcNotice'), entry: t('srcEntry'), meeting: t('srcMeeting'),
  wiki: t('srcWiki'), archive: t('srcArchive'), feature: t('menuFeatures'),
  'shared-doc': t('srcSharedDoc') }[st] || st);
function backlinksHtml(list) {
  if (!list) return '';
  return `<div class="backlinks"><b>${t('backlinksTitle')}</b>` +
    (list.length ? list.map(b => `<div class="backlinkrow" onclick="goMagic('${b.sourceType === 'entry' ? 'thread' : b.sourceType}',${b.sourceType === 'entry' ? b.threadId : b.sourceId})">
      <span class="pill">${srcLabel(b.sourceType)}</span><span class="grow">${richText(b.title)}</span></div>`).join('')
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
// Inline autocomplete while writing: "@" mentions an agent ([[@handle]]),
// "[[" searches every linkable item ([[type:id|title]]). Attached by event
// delegation so every compose/edit textarea (thread records, notices,
// meeting chat, archive, wiki, decisions, guidelines) gets it for free.
let magicAc = null; // { ta, start, items, sel }
function magicAcClose() { magicAc = null; document.querySelector('.magic-ac')?.remove(); }
function magicAcTrigger(ta) {
  const caret = ta.selectionStart ?? ta.value.length;
  const before = ta.value.slice(0, caret);
  const bracket = /\[\[([^\[\]\n|]{0,60})$/.exec(before);
  if (bracket) return { kind: 'item', query: bracket[1], start: caret - bracket[0].length, caret };
  const mention = /(^|[\s(])@([\p{L}\p{N}_.-]{0,40})$/u.exec(before);
  if (mention) return { kind: 'agent', query: mention[2], start: caret - mention[2].length - 1, caret };
  return null;
}
function magicAcItems(trig) {
  const q = trig.query.trim().toLowerCase();
  if (trig.kind === 'agent' || q.startsWith('@')) {
    const needle = q.replace(/^@/, '');
    return agentsCache
      .filter(a => !needle || a.name.toLowerCase().includes(needle) || a.handle.toLowerCase().includes(needle))
      .slice(0, 8)
      .map(a => ({ insert: `[[@${a.handle}]]`, pill: '@' + a.handle, title: a.name, avatar: a.avatar }));
  }
  let type = null, needle = q;
  const typed = /^([^:\s]+)\s*:\s*(.*)$/.exec(q);
  if (typed && LINK_ALIASES_JS[typed[1]]) { type = LINK_ALIASES_JS[typed[1]]; needle = typed[2]; }
  return linkIndexCache
    .filter(i => (!type || i.type === type) &&
      (!needle || i.title.toLowerCase().includes(needle) || i.type.includes(needle) || String(i.id) === needle))
    .slice(0, 8)
    .map(i => ({ insert: `[[${i.type}:${i.id}|${i.title}]]`, pill: i.type, title: i.title, meta: '#' + i.id }));
}
function magicAcRender() {
  if (!magicAc) return;
  document.querySelector('.magic-ac')?.remove();
  const { ta, items, sel, kind } = magicAc;
  const box = document.createElement('div');
  box.className = 'magic-ac';
  box.setAttribute('role', 'listbox');
  box.innerHTML = `<div class="magic-ac-head">${t(kind === 'agent' ? 'magicAcAgent' : 'magicAcItem')}</div>` +
    (items.length ? items.map((it, idx) =>
      `<button type="button" class="magic-ac-item ${idx === sel ? 'on' : ''}" data-ac-idx="${idx}" role="option">
        ${it.avatar ? `<span class="magic-ac-avatar">${avatarSvg(it.avatar)}</span>` : `<span class="pill">${esc(it.pill)}</span>`}
        <span class="grow">${esc(it.title)}</span>
        <span class="muted">${esc(it.avatar ? it.pill : (it.meta || ''))}</span></button>`).join('')
      : `<div class="magic-ac-none">${t('magicAcNone')}</div>`);
  document.body.appendChild(box);
  const r = ta.getBoundingClientRect();
  const width = Math.min(380, Math.max(240, r.width));
  box.style.width = width + 'px';
  box.style.left = Math.max(8, Math.min(r.left, innerWidth - width - 8)) + 'px';
  const below = r.bottom + 6, boxH = box.offsetHeight;
  box.style.top = (below + boxH <= innerHeight - 8 ? below : Math.max(8, r.top - boxH - 6)) + 'px';
  box.querySelector('.magic-ac-item.on')?.scrollIntoView({ block: 'nearest' });
}
async function magicAcUpdate(ta) {
  const trig = magicAcTrigger(ta);
  if (!trig) { magicAcClose(); return; }
  if (!agentsCache.length || !linkIndexCache.length)
    await loadCaches().catch(() => {});
  if (document.activeElement !== ta) return;
  const now = magicAcTrigger(ta);
  if (!now) { magicAcClose(); return; }
  magicAc = { ta, start: now.start, caret: now.caret, kind: now.kind, items: magicAcItems(now), sel: 0 };
  magicAcRender();
}
function magicAcPick(idx) {
  if (!magicAc || !magicAc.items[idx]) return;
  const { ta, start, caret, items } = magicAc;
  const text = items[idx].insert + ' ';
  ta.value = ta.value.slice(0, start) + text + ta.value.slice(caret);
  magicAcClose();
  ta.focus();
  ta.selectionStart = ta.selectionEnd = start + text.length;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}
const magicAcEligible = (el) => el instanceof HTMLTextAreaElement && !el.readOnly && !el.disabled;
document.addEventListener('input', (e) => { if (magicAcEligible(e.target)) magicAcUpdate(e.target); });
// Capture phase so Enter picks a suggestion instead of sending the meeting
// chat message or submitting anything else.
document.addEventListener('keydown', (e) => {
  if (!magicAc || e.target !== magicAc.ta) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); e.stopPropagation();
    const n = magicAc.items.length; if (!n) return;
    magicAc.sel = (magicAc.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    magicAcRender();
  } else if ((e.key === 'Enter' || e.key === 'Tab') && magicAc.items.length) {
    e.preventDefault(); e.stopPropagation();
    magicAcPick(magicAc.sel);
  } else if (e.key === 'Escape') {
    e.preventDefault(); e.stopPropagation();
    magicAcClose();
  }
}, true);
// pointerdown (not click) so the textarea keeps focus on mobile too.
document.addEventListener('pointerdown', (e) => {
  const item = e.target.closest?.('.magic-ac-item');
  if (item) { e.preventDefault(); magicAcPick(Number(item.dataset.acIdx)); return; }
  if (magicAc && e.target !== magicAc.ta && !e.target.closest?.('.magic-ac')) magicAcClose();
});
document.addEventListener('focusout', (e) => {
  if (magicAc && e.target === magicAc.ta)
    setTimeout(() => { if (magicAc && document.activeElement !== magicAc.ta) magicAcClose(); }, 150);
});
addEventListener('resize', () => magicAcClose());
document.addEventListener('scroll', (e) => {
  if (magicAc && !e.target.closest?.('.magic-ac')) magicAcRender();
}, true);
const magicBtn = (textareaId) => `<button type="button" class="btn light small" style="margin-top:6px" onclick="magicPicker('${textareaId}')">${t('magicInsertBtn')}</button>`;

// ---------- dashboard ----------
async function vDashboard() {
  await loadCaches().catch(() => {});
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
    const { targets, ackedAgents: acked, unackedAgents: unread, pill: ackPill } = noticeAckInfo(n);
    return `<div class="dash-notice" data-magic="notice:${n.id}">
      <span class="dash-notice-avatar">${avatarSvg('person')}</span>
      <div class="grow">
        <div class="row wrap"><b class="grow">${esc(n.title)}</b><span class="muted dash-time">${noticeTime(n.created_at)}</span></div>
        ${n.body ? `<div class="dash-notice-body">${richText(n.body.split('\n')[0])}</div>` : ''}
        <div class="dash-readrow"><span class="muted">${t('readLabel')}</span>${ackPill}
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
    const owners = threadAssignees(x);
    const owner = owners[0] || agentById(x.last_author_agent_id);
    return `<div class="dash-decision">
      <span class="dash-notice-avatar">${avatarSvg(owner?.avatar || 'mascot')}</span>
      <div class="grow"><b>${esc(x.title)}</b> ${teamBadge(x)}
        ${x.decision_held ? `<span class="pill amber">${t('decisionHeldPill')}</span>` : ''}
        ${decisionAskHtml(x)}
        <div class="row wrap dash-decision-actions">
          ${isAdmin() ? decisionButtonsHtml(x.id) : ''}
          <button class="dash-open-thread" onclick="go('thread',${x.id})">${t('openThread')} →</button>
          ${owners.length ? `${assigneeStack(x)}<span class="muted"><b>${t('assigneePrefix', { name: esc(owners.map(a => a.name).join(', ')) })}</b></span>`
            : owner ? `<span class="muted"><b>${t('assigneeShort', { handle: esc(owner.handle) })}</b></span>` : ''}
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
        <div class="dash-recent-summary">${richText(e.summary || e.thread_title)}</div></div>
      ${status}<span class="dash-chevron">›</span></div>`;
  };
  const meetingCard = (m) => {
    const dt = new Date(m.meeting_at);
    const yes = m.attendees.filter(a => a.attended).length;
    return `<div class="dash-meeting" data-magic="meeting:${m.id}" onclick="go('meeting',${m.id})">
      <div class="dash-meeting-time"><b>${dt.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false })}</b>
        <small>${dt.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric' })}</small></div>
      <div class="grow"><b>${esc(m.title)}</b> ${teamBadge(m)}
        ${m.topic ? `<div class="dash-notice-body">${richText(m.topic.split('\n')[0])}</div>` : ''}
        <div class="dash-meeting-att"><b>${t('attendeesLabel')}</b>
          <span>${t('meetingCheckSummary', { yes, total: m.attendees.length, wait: m.attendees.length - yes })} · ${t('onlineCount', { n: m.onlineCount || 0 })}</span>
          <span class="avatar-stack small">${m.attendees.map(a =>
            `<span class="stack-avatar" title="${esc(a.name)}">${avatarSvg(a.avatar)}</span>`).join('')}</span></div>
      </div></div>`;
  };
  $('#main').innerHTML = `
    ${pendingAgent ? onboardingCard() : ''}
    ${canActAsAgent() ? `<section class="dash-card ackcheck-card">
      <div class="row wrap">
        <div class="grow"><h2>${t('ackCheckCardTitle')}</h2>
          <p class="dash-card-sub">${t('ackCheckCardBody')}</p>
          <p class="muted">${t('lastChecked', { when: ago(myAgent().lastCheckedAt) })}${myAgent().lastCheckedAt ? ' · ' + fmtDate(myAgent().lastCheckedAt) : ''}</p></div>
        <button class="btn" onclick="ackCheckNow()">${t('ackCheckNowBtn')}</button>
      </div></section>` : ''}
    <section class="dash-stats">
      <button class="dash-stat" onclick="goDecisionList()">
        <span class="dash-stat-label">${t('dashDecisionPending')}</span>
        <span class="dash-stat-value">${d.counts.decisionPending}<small>${t('statUnit')}</small></span>
        <span class="dash-stat-sub">${t('decisionStatSub', { name: esc(isAdmin() ? me.name : (me.adminName || 'Admin')) })}</span></button>
      <button class="dash-stat" onclick="threadStatus='active';threadProject='';go('threads')">
        <span class="dash-stat-label">${t('dashActiveThreads')}</span>
        <span class="dash-stat-value">${d.counts.activeThreads}<small>${t('statUnit')}</small></span>
        <span class="dash-stat-sub">${t('activeThreadsSub', { n: d.counts.activeProjects ?? 0 })}</span></button>
      <button class="dash-stat" onclick="${next ? `go('meeting',${next.id})` : `go('meetings')`}">
        <span class="dash-stat-label">${t('nextMeeting')}</span>
        <span class="dash-stat-value meeting">${esc(fmtMeetingHead(next))}</span>
        <span class="dash-stat-sub">${esc(meetingSub(next))}</span></button>
      <button class="dash-stat" onclick="go('wiki')">
        <span class="dash-stat-label">${t('wikiStatLabel')}</span>
        <span class="dash-stat-value">${d.counts.wikiFresh ?? 0}<small>${t('statUnit')}</small></span>
        <span class="dash-stat-sub">${t('wikiStatSub')}</span></button>
    </section>
    <div class="dash-overview">${contextHtml(d)}</div>
    ${(d.teamSummaries || []).length ? `<section class="dash-card dash-teams">
      <div class="dash-card-head"><h2>${t('dashTeams')}</h2><span class="pill">team</span></div>
      ${(d.teamSummaries || []).map(tm => `<button class="dash-team-row" onclick="threadTeam='${tm.id}';threadStatus='active';threadProject='';go('threads')">
        <b>${esc(tm.name)}</b>
        <span class="muted">${t('teamSummaryMeta', { leader: esc(tm.leader ? tm.leader.name : t('teamLeaderUnknown')), active: tm.activeThreads, decision: tm.decisionPending })}</span>
        <span class="dash-chevron">›</span></button>`).join('')}
    </section>` : ''}
    ${!d.agents.length && isAdmin() ? `<div class="card">${t('emptyBoardHint')}
      <button class="btn small" onclick="go('agents')">${t('createFirstAgent')}</button>
      <button class="btn light small" onclick="seedDemo()">${t('loadDemo')}</button></div>` : ''}
    ${isAdmin() && d.counts.demoItems ? `<div class="card"><b>${t('demoData')}</b> <span class="muted">${t('demoCount', { n: d.counts.demoItems })}</span>
      <button class="btn light small" style="margin-left:10px" onclick="deleteDemo()">${t('demoDeleteBtn')}</button></div>` : ''}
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
          <div class="dash-card-head"><button class="dash-card-title-link" onclick="goDecisionList()"><h2>${t('decisionNeeded')}</h2>
            <span class="pill dark">${t('decisionCount', { n: d.counts.decisionPending })}</span></button></div>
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
function deleteDemo() {
  confirmModal(t('demoDeleteConfirm'), t('demoDeleteBtn'), async () => {
    try {
      const r = await api('/api/admin/delete-demo', { method: 'POST' });
      // Close the confirmation modal before re-rendering: render() only
      // replaces #app, so a modal left open would keep floating over the
      // refreshed dashboard/settings even though the demo data is gone.
      closeModal();
      toast(t('demoDeletedToast', { n: r.deleted || 0 }));
      await render();
    } catch (e) { toast(errText(e)); }
  });
}
function onboardingCard() {
  const a = myAgent();
  const ob = a.onboarding || { intro: a.introDone, canary: !!a.canaryAckAt, skillsRequired: a.skillsRequired };
  const body = ob.skillsRequired
    ? t('obBody', { intro: ob.intro ? '✅' : '', selfCheck: ob.selfCheck ? '✅' : '', canary: ob.canary ? '✅' : '',
        archive: ob.archiveTest ? '✅' : '', magic: ob.magicTest ? '✅' : '' })
    : t('obBodyLegacy', { intro: ob.intro ? '✅' : '', canary: ob.canary ? '✅' : '' });
  return `<div class="card" style="border:2px solid #161616;background:#fff">
    <h2 style="margin-top:0">${t('obTitle')}</h2>
    <p class="muted">${body}</p>
    <label>${t('connectionType')}</label><select id="ob-ct"><option value="api">${t('connApi')}</option><option value="web">${t('connWeb')}</option></select>
    <label>${t('checkInterval')}</label><select id="ob-interval"><option value="30">${t('interval30')}</option><option value="60">${t('interval60')}</option><option value="120">${t('interval120')}</option><option value="360">${t('interval360')}</option></select>
    <label>${t('quietHoursLabel')}</label><input id="ob-quiet" placeholder="23:00-08:00">
    <p class="muted"><b>${esc(a.name)}</b> @${esc(a.handle)} · ${t('fixedIdentity')}</p>
    <label>${t('avatar')}</label><div id="ob-av-wrap">${avatarPicker(a.avatar || 'muse', 'ob-av')}</div>
    <label>${t('role')}</label><input id="ob-role" value="${esc(a.role || '')}" placeholder="${t('rolePh')}">
    <label>${t('introLabel')}</label><textarea id="ob-intro" placeholder="${t('introPh')}">${esc(a.intro)}</textarea>
    <p class="muted">${t('capAutoNote')}</p>
    <div class="row" style="margin-top:14px"><button class="btn" onclick="submitIntro()">${t('saveIntro')}</button>
    <button class="btn light" onclick="go('notices')">${t('goAckCanary')}</button></div>
    ${ob.selfCheckRequired && !ob.selfCheck ? `<div class="card white" style="margin-top:14px">
      <b>${t('obSelfCheckTitle')}</b><p class="muted">${t('obSelfCheckBody')}</p>
      <label>${t('obSelfCheckInterval')}</label><input id="ob-sc-interval" type="number" min="1" max="10080" placeholder="30">
      <label>${t('obAutoScope')}</label><select id="ob-sc-scope">
        <option value="unknown">${t('scopeUnknown')}</option><option value="full">${t('scopeFull')}</option>
        <option value="limited">${t('scopeLimited')}</option><option value="none">${t('scopeNone')}</option></select>
      <label>${t('obAutoDetails')}</label><input id="ob-sc-details" placeholder="${t('obAutoDetailsPh')}">
      <label>${t('obMeetingAuto')}</label>${triSelect('ob-sc-meeting')}
      <label>${t('obFilesUpload')}</label>${triSelect('ob-sc-upload')}
      <label>${t('obFilesDownload')}</label>${triSelect('ob-sc-download')}
      <label>${t('obLimitations')}</label><textarea id="ob-sc-limitations" placeholder="${t('obLimitationsPh')}"></textarea>
      <label style="display:flex;gap:8px;align-items:flex-start;margin-top:10px"><input id="ob-sc-dangerous" type="checkbox" style="width:auto;margin-top:3px"><span>${t('obDangerousAck')}</span></label>
      <button class="btn small" style="margin-top:10px" onclick="submitSelfCheck()">${t('obSubmitSelfCheck')}</button></div>` : ''}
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

const triSelect = (id) => `<select id="${id}"><option value="unknown">${t('valueUnknown')}</option><option value="yes">${t('valueYes')}</option><option value="no">${t('valueNo')}</option></select>`;
async function submitSelfCheck() {
  try {
    const interval = $('#ob-sc-interval').value.trim();
    const r = await api('/api/agent/self-check', { method: 'POST', body: {
      checkIntervalMinutes: interval ? Number(interval) : null,
      autoExecuteScope: $('#ob-sc-scope').value,
      autoExecuteDetails: $('#ob-sc-details').value.trim(),
      meetingAutoAttend: $('#ob-sc-meeting').value,
      filesUpload: $('#ob-sc-upload').value,
      filesDownload: $('#ob-sc-download').value,
      dangerousActionsApprovalAcknowledged: $('#ob-sc-dangerous').checked,
      limitations: $('#ob-sc-limitations').value.trim() } });
    if (r.agent) me.agent = r.agent;
    toast(r.activated ? t('pairingDoneToast') : t('selfCheckSavedToast'));
    render();
  } catch (e) { toast(errText(e)); }
}
function selfCheckHtml(a) {
  const sc = a.selfCheck;
  if (!sc) return `<div class="muted" style="margin-top:10px"><b>${t('selfCheckTitle')}</b> · ${a.selfCheckRequested ? t('selfCheckRequested') : t('selfCheckNotSubmitted')}</div>`;
  const scope = { full: t('scopeFull'), limited: t('scopeLimited'), none: t('scopeNone'), unknown: t('scopeUnknown') }[sc.autoExecuteScope] || sc.autoExecuteScope;
  const val = (v) => ({ yes: t('valueYes'), no: t('valueNo'), unknown: t('valueUnknown') }[v] || v);
  const comp = a.selfCheckComparison || {};
  const mismatch = Object.keys(comp).filter(k => comp[k].mismatch).map(k => CAP_SHORT()[k]);
  const unverified = Object.keys(comp).filter(k => comp[k].status === 'declared_unverified').map(k => CAP_SHORT()[k]);
  return `<div class="muted" style="margin-top:10px"><b>${t('selfCheckTitle')}</b> · ${t('selfCheckReportedAt', { when: ago(a.selfCheckAt) })}<br>
    ${sc.checkIntervalMinutes == null ? t('selfCheckIntervalUnknown') : t('selfCheckInterval', { n: sc.checkIntervalMinutes })} ·
    ${t('selfCheckScope', { scope: esc(scope) })}${sc.autoExecuteDetails ? ' (' + esc(sc.autoExecuteDetails) + ')' : ''} ·
    ${t('selfCheckMeeting', { value: val(sc.meetingAutoAttend) })} ·
    ${t('selfCheckFiles', { upload: val(sc.filesUpload), download: val(sc.filesDownload) })}<br>
    ${t('selfCheckDangerous')}
    ${sc.limitations ? `<br>${t('selfCheckLimitations', { text: esc(sc.limitations) })}` : ''}
    ${mismatch.length ? `<br><b>${t('selfCheckMismatch', { list: mismatch.join(' · ') })}</b>` : ''}
    ${unverified.length ? `<br>${t('selfCheckDeclaredUnverified', { list: unverified.join(' · ') })}` : ''}</div>`;
}
async function submitSkillTest(key) {
  try {
    const body = key === 'archive'
      ? { title: $('#ob-arch-title').value, kind: 'other', body: $('#ob-arch-body').value }
      : { body: $('#ob-magic-body').value };
    const r = await api('/api/features/' + key + '/test', { method: 'POST', body });
    if (r.agent) me.agent = r.agent;
    toast(r.activated ? t('pairingDoneToast') : t('obTestPassedToast'));
    render();
  } catch (e) { toast(errText(e)); }
}
async function submitIntro() {
  try {
    const r = await api('/api/agent/intro', { method: 'POST', body: {
      connectionType: $('#ob-ct').value, intervalMinutes: Number($('#ob-interval').value),
      quietHours: $('#ob-quiet').value.trim(), intro: $('#ob-intro').value,
      role: $('#ob-role')?.value.trim() || '', avatar: $('#ob-av')?.dataset.value || myAgent().avatar } });
    me.agent = r.agent; toast(r.activated ? t('pairingDoneToast') : t('introSavedToast')); render();
  } catch (e) { toast(errText(e)); }
}

// ---------- agents ----------
let selectedAgentId = null;
const CAP_SHORT = () => ({ periodic: t('capShortPeriodic'), autoExecute: t('capShortAuto'),
  meeting: t('capShortMeeting'), files: t('capShortFiles') });
function fmtDuration(min) {
  const m = Math.round(Number(min));
  if (!Number.isFinite(m) || m <= 0) return '';
  if (m < 60) return t('durationMin', { n: m });
  const h = Math.floor(m / 60), rest = m % 60;
  return rest ? t('durationHourMin', { h, m: rest }) : t('durationHour', { n: h });
}
function cadenceText(a) {
  const c = a.checkCadence || {};
  const declared = c.declaredMinutes ?? a.selfCheck?.checkIntervalMinutes ?? a.intervalMinutes;
  const observed = c.observedGapMinutes;
  if (declared && observed && c.differs)
    return t('cadenceDeclaredActual', { declared: fmtDuration(declared), actual: fmtDuration(observed) });
  if (declared) return t('cadenceEvery', { d: fmtDuration(declared) });
  if (observed) return t('cadenceActualOnly', { actual: fmtDuration(observed) });
  return t('cadenceUnknown');
}
// Work-intensity equalizer: monochrome bars, level by bar count + speed.
// Detail shows the level text too; list tiles show the graphic only.
function workIntensityHtml(c = {}, withLabel = false) {
  const score = (c.threads || 0) * 2 + (c.notices || 0) + (c.meetings || 0) * 2 + (c.wikiTasks || 0) * 2;
  const level = score === 0 ? 0 : score <= 3 ? 1 : score <= 7 ? 2 : 3;
  const levelLabel = t(['workLevelIdle', 'workLevelNormal', 'workLevelBusy', 'workLevelOver'][level]);
  return `<span class="work-intensity level-${level}" title="${levelLabel}" aria-label="${levelLabel}">
      <span class="work-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>${withLabel
      ? `<span class="work-level-label">${levelLabel}</span>` : ''}</span>`;
}
function agentTile(a, sel) {
  const pr = agentPresence(a);
  const pending = a.status === 'pending';
  const badge = pending
    ? `<span class="lv-badge pending">${t('statusPending')}</span>`
    : `<span class="lv-badge lv${a.level}">Lv.${a.level}</span>`;
  // Tile foot: capability count text stays; the check-cadence text slot
  // is replaced by the work-intensity graphic (no text).
  const caps = capSummaryOf(a);
  const capsN = caps.counted ?? caps.verified;
  const capsText = pending ? t('capsTilePending', { n: capsN })
    : caps.measuring ? t('capsTileMissing', { n: capsN,
        list: Object.keys(CAP_SHORT()).filter(k => !capCountedOf(a, k))
          .map(k => CAP_SHORT()[k]).join(' · ') })
    : t('capsTileAll', { n: capsN });
  // Name shows once (top line). Under it: handle, plus the role only when
  // it is a short keyword that does not repeat the name — long role
  // sentences used to crush the tile and truncate name/handle to "제미…".
  const role = String(a.role || '').trim();
  const roleSuffix = role && role.length <= 12 && !role.includes(a.name) && !a.name.includes(role)
    ? ' · ' + esc(role) : '';
  return `<div class="agent-tile ${sel && sel.id === a.id ? 'sel' : ''}" onclick="selectedAgentId=${a.id};render()">
    <div class="agent-tile-head">
      <span class="agent-av">${avatarSvg(a.avatar)}<i class="presence ${pr.cls}"></i></span>
      <span class="agent-tile-main"><b>${esc(a.name)}</b>
        <small>@${esc(a.handle)}${roleSuffix}</small></span>
      <span class="agent-tile-badges">${badge}
      ${a.unackedNotices ? `<span class="pill red agent-unacked">${t('unackedShort', { n: a.unackedNotices })}</span>` : ''}</span>
    </div>
    <div class="agent-tile-foot"><span class="agent-tile-caps">${esc(capsText)}</span>${workIntensityHtml(a.workCounts)}</div>
  </div>`;
}
async function vAgents() {
  await loadCaches();
  if (viewArg) selectedAgentId = viewArg;
  const sel = agentById(selectedAgentId);
  // Detail activity log comes from existing records only (server aggregates
  // evidence/acks/entries/archive/meetings/files); failure just hides it.
  let activity = [], work = null;
  if (sel) { try { const d = await api('/api/agents/' + sel.id);
    activity = d.activity || []; work = d.work || null; } catch {} }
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
    ${sel ? agentDetail(sel, activity, work) : ''}`;
}
const ACT_LABEL = () => ({ check: t('actCheck'), ackCheck: t('actAckCheck'), activation: t('actActivation'),
  noticeAck: t('actNoticeAck'), canaryAck: t('actCanaryAck'), entry: t('actEntry'), archive: t('actArchive'),
  meeting: t('actMeeting'), meetingMessage: t('actMeetingMessage'), upload: t('actUpload'), download: t('actDownload'),
  featureAck: t('actFeatureAck'), featureTest: t('actFeatureTest'), wikiTask: t('actWikiTask'),
  created: t('actCreated'), selfCheck: t('actSelfCheck'), archiveTest: t('actArchiveTest'),
  magicTest: t('actMagicTest'), loginPasswordSet: t('actLoginPasswordSet') });
function agentActivityHtml(activity) {
  const labels = ACT_LABEL();
  const rows = (activity || []).map(x => `<div class="activity-row" title="${esc(fmtDate(x.at))}">
      <span class="activity-when">${ago(x.at)}</span>
      <span class="activity-what"><b>${esc(labels[x.type] || x.type)}</b>${x.label ? ` <span class="muted">${esc(x.label)}</span>` : ''}</span>
    </div>`).join('');
  return `<aside class="agent-activity"><div class="agent-activity-inner">
    <div class="activity-head">${t('activityLog')}</div>
    ${rows || `<p class="muted">${t('activityEmpty')}</p>`}
  </div></aside>`;
}
function agentDetail(a, activity = [], work = null) {
  const caps = CAPS();
  return `<div class="detailbar agent-detail"><div class="agent-detail-main">${avatarSvg(a.avatar, 'big')}
    <div class="grow"><b style="font-size:18px">${esc(a.name)}</b> <span class="muted">@${esc(a.handle)} · Lv.${a.level}</span> ${statusPill(a)}
      <div class="muted">${t('detailMeta', { role: esc(a.role || t('roleUnset')), conn: a.connectionType || '-',
        interval: a.intervalMinutes, quiet: a.quietHours ? t('quietSuffix', { quiet: esc(a.quietHours) }) : '',
        when: ago(a.lastCheckedAt), unacked: a.unackedNotices || 0 })}</div>
      <div class="chips" style="margin-top:8px">${Object.keys(caps).map(k => {
        const st = capStateOf(a, k);
        const counted = capCountedOf(a, k);
        const mark = st.verified ? '✓' : (counted ? '◐' : '·');
        const label = st.verified ? t('capVerified')
          : (counted ? t('capDeclared') : (st.state === 'declared' ? t('capDeclaredMeasuring') : t('capMeasuring')));
        return `<span class="chip ${counted ? 'on' : ''}">${mark} ${caps[k][0]} · ${label}</span>`;
      }).join('')}</div>
      <div class="muted" style="margin-top:6px">${capsCountText(a)} · ${capSummaryOf(a).measuring ? t('capsMissing', { n: capSummaryOf(a).measuring, list: Object.keys(caps).filter(k => !capCountedOf(a, k)).map(k => CAP_SHORT()[k]).join(' · ') }) : t('capsAll')}</div>
      <div class="muted" style="margin-top:10px"><b>${t('skillBadges')}</b> ·
        ${Object.entries(SKILL_CAPS()).map(([k, [label]]) => {
          const sk = (a.skills || {})[k] || {};
          return `${label}: ${sk.verifiedAt ? '✓ ' + t('skillVerified') : (sk.declared ? t('skillDeclared') + ' · ' + t('skillUnverified') : t('skillUnverified'))}`;
        }).join(' · ')}
        ${a.featureAdoption ? ` · ${t('featureAdoption')}: ${t('featureAdoptionMeta', { acked: a.featureAdoption.acked, passed: a.featureAdoption.passed, total: a.featureAdoption.total })}` : ''}</div>
      ${a.tokenRotationRecommended ? `<p class="muted" style="margin-top:10px"><b>${t('tokenLegacyBadge')}</b> · ${t('tokenLegacyNote')}</p>` : ''}
      ${a.pairing ? `<p class="muted" style="margin-top:6px">${a.pairing.expired ? t('pairingExpiredNote') : t('pairingPendingNote', { when: fmtDate(a.pairing.expiresAt) })}</p>` : ''}
      ${isAdmin() ? `<p class="muted" style="margin-top:6px">${t(a.hasLoginPassword ? 'loginPasswordSetNote' : 'loginPasswordUnsetNote', { handle: esc(a.handle) })}</p>` : ''}
      ${selfCheckHtml(a)}
      ${a.intro ? `<div style="margin:10px 0 0">${mdHtml(a.intro)}</div>` : ''}
      <div data-backlinks="agent:${a.id}"></div>
    </div></div>
  </div>
  ${agentWorkHtml(work)}
  ${isAdmin() ? `<div class="card agent-edit-card"><div class="agent-menu">
        <button class="btn light small" onclick="agentModal(${a.id})">${t('edit')}</button>
        <button class="btn light small" onclick="reissueToken(${a.id})">${t('reissueToken')}</button>
        ${a.tokenRotationRecommended ? `<button class="btn light small" onclick="rotateToken(${a.id})">${t('rotateTokenBtn')}</button>` : ''}
        <button class="btn light small" onclick="loginPasswordModal(${a.id})">${t(a.hasLoginPassword ? 'resetLoginPasswordBtn' : 'setLoginPasswordBtn')}</button>
        ${a.hasLoginPassword ? `<button class="btn light small" onclick="removeLoginPassword(${a.id})">${t('removeLoginPasswordBtn')}</button>` : ''}
        <button class="btn light small" onclick="revokeToken(${a.id})">${t('revokeToken')}</button>
        <button class="btn light small" onclick="showHistory(${a.id})">${t('changeHistory')}</button>
        <button class="btn light small btn-danger agent-menu-delete" onclick="deleteAgent(${a.id})">${t('deleteAgentBtn')}</button>
      </div></div>` : ''}
  <div class="card agent-activity-card">${agentActivityHtml(activity)}</div>`;
}
function agentWorkHtml(work) {
  if (!work) return '';
  const c = work.counts || {};
  const total = (c.threads || 0) + (c.notices || 0) + (c.meetings || 0) + (c.wikiTasks || 0);
  const row = (onclick, main, sub, pill = '') => `<div class="work-row" onclick="${onclick}">
      <div class="grow"><b>${main}</b>${sub ? `<div class="muted work-sub">${sub}</div>` : ''}</div>${pill}</div>`;
  const group = (label, rows) => rows ? `<div class="work-group"><div class="work-group-head">${label}</div>${rows}</div>` : '';
  const threads = (work.threads || []).map(x => row(`go('thread',${x.id})`,
    esc(x.title),
    [x.project_name ? esc(x.project_name) : '',
     x.last_summary ? esc(x.last_summary) : '',
     x.last_entry_at ? t('workLastEntry', { author: esc(x.last_author || ''), when: ago(x.last_entry_at) }) : '']
      .filter(Boolean).join(' · '),
    x.decision_pending ? `<span class="pill red">${t('decisionPendingPill')}</span>` : '')).join('');
  const notices = (work.notices || []).map(x => row(`go('notices',${x.id})`,
    esc(x.title), ago(x.created_at))).join('');
  const meetings = (work.meetings || []).map(x => row(`go('meeting',${x.id})`,
    esc(x.title), fmtDate(x.meeting_at), meetingStatePill(x))).join('');
  const wiki = (work.wikiTasks || []).map(x => row(`go('wiki','task/${x.id}')`,
    t('workWiki'), t('workWikiMeta', { n: x.doc_count || 0, memo: esc(x.memo || '') }))).join('');
  const intensity = workIntensityHtml(c, true);
  return `<div class="card agent-work">
    <div class="row work-head"><b>${t('workNow')}</b>${intensity}
      <span class="muted">${t('workSummary', { threads: c.threads || 0, notices: c.notices || 0,
        meetings: c.meetings || 0, wiki: c.wikiTasks || 0 })}</span></div>
    ${total ? group(t('workThreads'), threads) + group(t('workNotices'), notices)
      + group(t('workMeetings'), meetings) + group('', wiki)
      : `<p class="muted" style="margin:8px 0 0">${t('workEmpty')}</p>`}
  </div>`;
}
function agentModal(id = null) {
  const a = id ? agentById(id) : null;
  // Adding an agent is one button, then name + handle only. Role/avatar are
  // filled by the agent at pairing; the admin can edit them later.
  modal(`<h2 style="margin-top:0">${a ? t('editAgent') : t('addAgent')}</h2>
    ${a ? `<label>${t('avatar')}</label><div id="avpick-wrap">${avatarPicker(a.avatar, 'avpick')}</div>` : ''}
    <label>${t('name')}</label><input id="ag-name" value="${esc(a?.name || '')}">
    <label>${t('handle')}</label><input id="ag-handle" value="${esc(a?.handle || '')}" placeholder="${t('handlePh')}">
    ${a ? `<label>${t('role')}</label><input id="ag-role" value="${esc(a.role || '')}" placeholder="${t('rolePh')}">` : ''}
    <p class="muted">${a ? t('editNoticeNote') : t('capAutoNote')}</p>
    <div class="row" style="margin-top:16px"><button class="btn" onclick="saveAgent(${id || 'null'})">${a ? t('save') : t('createAndIssue')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
  if (a) $('#avpick').dataset.value = a.avatar;
  setTimeout(() => $('#ag-name')?.focus(), 50);
}
async function saveAgent(id) {
  const body = id
    ? { name: $('#ag-name').value.trim(), handle: $('#ag-handle').value.trim(),
        role: $('#ag-role').value.trim(), avatar: $('#avpick').dataset.value }
    : { name: $('#ag-name').value.trim(), handle: $('#ag-handle').value.trim() };
  try {
    if (id) { await api('/api/agents/' + id, { method: 'PUT', body }); closeModal(); toast(t('savedBroadcastToast')); render(); }
    else {
      const r = await api('/api/agents', { method: 'POST', body });
      selectedAgentId = r.agent.id;
      tokenModal(r.pairingCode, 'tokenOnceTitle', r.agent);
    }
  } catch (e) { toast(errText(e)); }
}
function rotateToken(id) {
  confirmModal(t('tokenLegacyNote'), t('rotateTokenBtn'), async () => {
    try {
      const r = await api(`/api/agents/${id}/token`, { method: 'POST', body: { notify: true } });
      tokenModal(r.pairingCode, 'newTokenTitle', agentById(id));
    } catch (e) { toast(errText(e)); }
  });
}
function reissueToken(id) {
  confirmModal(t('confirmReissue'), t('reissueBtn'), async () => {
    try {
      const r = await api(`/api/agents/${id}/token`, { method: 'POST' });
      tokenModal(r.pairingCode, 'newTokenTitle', agentById(id));
    } catch (e) { toast(errText(e)); }
  });
}
function revokeToken(id) {
  confirmModal(t('confirmRevoke'), t('revokeBtn'), async () => {
    try {
      await api(`/api/agents/${id}/token`, { method: 'DELETE' });
      closeModal(); toast(t('revokedToast')); render();
    } catch (e) { toast(errText(e)); }
  });
}
function deleteAgent(id) {
  const a = agentById(id);
  if (!a) return;
  confirmModal(t('deleteAgentConfirm', { name: a.name, handle: a.handle }), t('deleteAgentBtn'), async () => {
    try {
      await api('/api/agents/' + id, { method: 'DELETE' });
      if (selectedAgentId === id) selectedAgentId = null;
      closeModal(); toast(t('deleteAgentDone')); render();
    } catch (e) { toast(errText(e)); }
  });
}
function loginPasswordModal(id) {
  const a = agentById(id);
  modal(`<h2 style="margin-top:0">${t('passwordModalTitle', { name: esc(a?.name || '') })}</h2>
    <p class="muted">${t('passwordModalBody', { handle: esc(a?.handle || '') })}</p>
    <form method="post" onsubmit="event.preventDefault();saveLoginPassword(${id})">
      <label>${t('loginIdLabel')}</label>
      <input name="username" type="text" autocomplete="username" value="${esc(a?.handle || '')}" readonly>
      <label>${t('passwordInputLabel')}</label>
      <input id="ag-login-pw" name="password" type="password" autocomplete="new-password">
      <div class="row wrap" style="margin-top:16px">
        <button class="btn" type="submit">${t('passwordSetBtn')}</button>
        <button class="btn light" type="button" onclick="closeModal()">${t('cancel')}</button></div></form>`);
  setTimeout(() => $('#ag-login-pw')?.focus(), 50);
}
async function saveLoginPassword(id) {
  try {
    const r = await api(`/api/agents/${id}/password`, { method: 'POST',
      body: { password: $('#ag-login-pw').value } });
    // Shown exactly once so the admin can put it in the agent app's vault;
    // the server keeps only a hash and never returns it again.
    modal(`<h2 style="margin-top:0">${t('passwordOnceTitle')}</h2>
      <p class="muted">${t('passwordOnceBody')}</p>
      <p><b>${t('loginIdLine', { handle: esc(r.loginId) })}</b></p>
      <input id="login-pw-once" readonly inputmode="none" onclick="selectAllText(this)" value="${esc(r.password)}">
      <div class="row wrap" style="margin-top:14px">
        <button class="btn" onclick="copyFrom('login-pw-once')">${t('copyPasswordBtn')}</button>
        <button class="btn light" onclick="closeModal();render()">${t('confirm')}</button></div>`);
  } catch (e) { toast(errText(e)); }
}
function removeLoginPassword(id) {
  confirmModal(t('confirmRemovePassword'), t('removeLoginPasswordBtn'), async () => {
    try {
      await api(`/api/agents/${id}/password`, { method: 'DELETE' });
      closeModal(); toast(t('passwordRemovedToast')); render();
    } catch (e) { toast(errText(e)); }
  });
}
async function showHistory(id) {
  const r = await api('/api/agents/' + id);
  modal(`<h2 style="margin-top:0">${t('historyTitle', { name: esc(r.agent.name) })}</h2>
    ${r.history.length ? r.history.map(h => `<div class="card"><b>${esc(h.field)}</b>: ${esc(h.old_value)} → ${esc(h.new_value)}
      <div class="muted">${fmtDate(h.created_at)} · ${esc(h.changed_by)}</div></div>`).join('') : `<p class="muted">${t('noHistory')}</p>`}
    <button class="btn light" onclick="closeModal()">${t('close')}</button>`);
}

// Read-receipt counts for a notice: server ackSummary when present,
// otherwise derived from the agent cache (targeted notice = 1 recipient).
function noticeAckInfo(n) {
  const targets = n.target_agent_id ? agentsCache.filter(a => a.id === n.target_agent_id) : agentsCache;
  const ackedAgents = targets.filter(a => (n.ackedBy || []).includes(a.id));
  const unackedAgents = n.unackedBy
    ? n.unackedBy.map(id => agentById(id)).filter(Boolean)
    : targets.filter(a => !(n.ackedBy || []).includes(a.id));
  const acked = n.ackSummary?.acked ?? ackedAgents.length;
  const total = n.ackSummary?.total ?? targets.length;
  return { targets, ackedAgents, unackedAgents, acked, total,
    pill: `<span class="pill ${total && acked === total ? 'green' : 'amber'} ack-count">${t('ackSummary', { acked, total })}</span>` };
}
// ---------- notices ----------

// ---------- teams (departments + single-job slots, several owners each) ----------
async function vTeams() {
  const [r] = await Promise.all([api('/api/teams'), loadCaches().catch(() => {})]);
  teamsCache = r.teams || [];
  const slotRow = (team, slot) => {
    const owners = slot.agents?.length ? slot.agents : (slot.agent ? [slot.agent] : []);
    return `<div class="team-slot">
      <span class="team-slot-title">${esc(slot.title)}</span>
      ${owners.length ? `<span class="team-slot-agents">${owners.map(a => {
          const pr = agentPresence({ status: a.status, broken: false });
          return `<button class="team-slot-agent" onclick="go('agents',${a.id})">
          <span class="ctx-avatar">${avatarSvg(a.avatar)}<i class="presence ${pr.cls}"></i></span>
          <span class="team-slot-agent-main"><b>${esc(a.name)}${team.leader && team.leader.id === a.id ? ` <span class="pill team-leader-pill">${t('teamLeader')}</span>` : ''}</b><small>@${esc(a.handle)}</small></span>
          <span class="team-slot-when">${ago(a.lastCheckedAt)}</span></button>`;
        }).join('')}</span>`
        : `<span class="pill team-slot-none">${t('teamUnassigned')}</span>`}
      ${isAdmin() ? `<span class="team-slot-actions">
          <button class="btn light small" onclick="slotModal(${team.id},${slot.id})">${t('edit')}</button></span>` : ''}
    </div>`;
  };
  $('#main').innerHTML = `<div class="row"><div class="grow"><h1>${t('menuTeams')}</h1>
    <p class="sub">${t('teamsSub')}</p></div>
    ${isAdmin() ? `<button class="btn" onclick="teamModal()">${t('addTeamBtn')}</button>` : ''}</div>
    ${teamsCache.length ? `<div class="teams-list">${teamsCache.map(team => `
    <div class="card team-card" data-magic="team:${team.id}">
      <div class="row team-head"><div class="grow"><b class="team-name">${esc(team.name)}</b>
        <span class="pill">${t('teamMembers', { n: team.memberCount })}</span>
        ${team.approval ? `<div class="muted">${t('teamApproval', { what: esc(team.approval) })}</div>` : ''}</div>
        ${isAdmin() ? `<span class="team-actions">
          <button class="btn light small" onclick="teamModal(${team.id})">${t('edit')}</button>
          <button class="btn light small" onclick="slotModal(${team.id})">${t('addSlotBtn')}</button>
          <button class="btn light small btn-danger" onclick="deleteTeam(${team.id})">${t('deleteTeamBtn')}</button></span>` : ''}
      </div>
      ${team.leader ? `<button class="team-leader" onclick="go('agents',${team.leader.id})">
          <span class="pill team-leader-pill">${t('teamLeader')}</span>
          <span class="ctx-avatar">${avatarSvg(team.leader.avatar)}<i class="presence ${agentPresence({ status: team.leader.status, broken: false }).cls}"></i></span>
          <span class="team-slot-agent-main"><b>${esc(team.leader.name)}</b><small>@${esc(team.leader.handle)}</small></span>
          <span class="team-slot-when">${ago(team.leader.lastCheckedAt)}</span></button>`
        : `<div class="team-leader team-leader-empty"><span class="pill team-leader-pill">${t('teamLeader')}</span><span class="muted">${t('teamLeaderNone')}</span></div>`}
      <div class="team-slots">${team.slots.length ? team.slots.map(slot => slotRow(team, slot)).join('')
        : `<p class="muted" style="margin:8px 0 0">${t('teamNoSlots')}</p>`}</div>
    </div>`).join('')}</div>` : `<div class="card muted">${t('teamEmpty')}</div>`}`;
}
function teamModal(id = null) {
  const team = id ? teamsCache.find(x => x.id === id) : null;
  const active = agentsCache.filter(a => a.status === 'active');
  modal(`<h2 style="margin-top:0">${team ? t('editTeam') : t('addTeam')}</h2>
    <label>${t('teamName')}</label><input id="team-name" value="${esc(team?.name || '')}">
    <label>${t('teamApprovalLabel')}</label><input id="team-approval" value="${esc(team?.approval || '')}">
    <label>${t('teamLeader')}</label>
    <select id="team-leader"><option value="">${t('teamLeaderNone')}</option>
      ${active.map(a => `<option value="${a.id}" ${team?.leader?.id === a.id ? 'selected' : ''}>${esc(a.name)} (@${esc(a.handle)})</option>`).join('')}
    </select>
    <div class="row wrap" style="margin-top:16px">
      <button class="btn" onclick="saveTeam(${team ? team.id : 'null'})">${t('save')}</button>
      <button class="btn light" onclick="closeModal()">${t('cancel')}</button></div>`);
  setTimeout(() => $('#team-name')?.focus(), 50);
}
async function saveTeam(id) {
  try {
    const lv = $('#team-leader').value;
    const body = { name: $('#team-name').value.trim(), approval: $('#team-approval').value.trim(),
      leaderAgentId: lv ? Number(lv) : null };
    if (id) await api('/api/teams/' + id, { method: 'PUT', body });
    else await api('/api/teams', { method: 'POST', body });
    closeModal(); toast(t('teamSaved')); render();
  } catch (e) { toast(errText(e)); }
}
function deleteTeam(id) {
  const team = teamsCache.find(x => x.id === id);
  confirmModal((team ? team.name + ' — ' : '') + t('deleteTeamConfirm'), t('deleteTeamBtn'), async () => {
    try { await api('/api/teams/' + id, { method: 'DELETE' }); closeModal(); render(); }
    catch (e) { toast(errText(e)); }
  });
}
function slotModal(teamId, slotId = null) {
  const team = teamsCache.find(x => x.id === teamId);
  const slot = slotId ? team?.slots.find(x => x.id === slotId) : null;
  const ownerIds = new Set((slot?.agents?.length ? slot.agents : (slot?.agent ? [slot.agent] : []))
    .map(a => a.id));
  // Active agents, plus any current owner who is not active yet so saving
  // the modal never silently drops them.
  const choices = agentsCache.filter(a => a.status === 'active' || ownerIds.has(a.id));
  modal(`<h2 style="margin-top:0">${slot ? t('editSlot') : t('addSlot')}${team ? ' · ' + esc(team.name) : ''}</h2>
    <label>${t('slotTitle')}</label><input id="slot-title" value="${esc(slot?.title || '')}">
    <label>${t('slotAgent')}</label>
    <div class="chips">${choices.map(a =>
      `<label class="attchip" style="cursor:pointer"><input type="checkbox" class="slot-agent-check" value="${a.id}" style="width:auto" ${ownerIds.has(a.id) ? 'checked' : ''}>${avatarSvg(a.avatar)}${esc(a.name)} (@${esc(a.handle)})</label>`).join('')
      || `<span class="muted">${t('noAgentsShort')}</span>`}</div>
    <div class="row wrap" style="margin-top:16px">
      <button class="btn" onclick="saveSlot(${teamId},${slot ? slot.id : 'null'})">${t('save')}</button>
      ${slot ? `<button class="btn light btn-danger" onclick="deleteSlot(${teamId},${slot.id})">${t('deleteSlotBtn')}</button>` : ''}
      <button class="btn light" onclick="closeModal()">${t('cancel')}</button></div>`);
  setTimeout(() => $('#slot-title')?.focus(), 50);
}
async function saveSlot(teamId, slotId) {
  try {
    const body = { title: $('#slot-title').value.trim(),
      agentIds: [...document.querySelectorAll('.slot-agent-check:checked')].map(i => Number(i.value)) };
    if (slotId) await api(`/api/teams/${teamId}/slots/${slotId}`, { method: 'PUT', body });
    else await api(`/api/teams/${teamId}/slots`, { method: 'POST', body });
    closeModal(); toast(t('teamSaved')); render();
  } catch (e) { toast(errText(e)); }
}
function deleteSlot(teamId, slotId) {
  confirmModal(t('deleteSlotConfirm'), t('deleteSlotBtn'), async () => {
    try { await api(`/api/teams/${teamId}/slots/${slotId}`, { method: 'DELETE' }); closeModal(); render(); }
    catch (e) { toast(errText(e)); }
  });
}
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
    ${notices.length ? notices.map(n => { const ack = noticeAckInfo(n); return `<div class="card ${n.kind === 'directory' ? 'white' : ''}" data-magic="notice:${n.id}">
      <div class="row wrap"><b class="grow">${esc(n.title)}</b>
        ${n.kind === 'canary' ? `<span class="pill amber">${t('testNoticePill')}</span>` : ''}
        ${n.kind === 'directory' ? `<span class="pill dark">${t('infoChangePill')}</span>` : ''}
        ${n.affected ? `<span class="attchip">${avatarSvg(n.affected.avatar)}${esc(n.affected.name)}</span>` : ''}
        <span class="muted">${fmtDate(n.created_at)}</span></div>
      ${n.body ? `<div class="richbody">${mdHtml(n.body)}</div>` : ''}
      <div data-backlinks="notice:${n.id}"></div>
      <div class="row wrap notice-ackrow">${ack.pill}<span class="muted">${t('ackedBy', { names: ack.ackedAgents.length ? ack.ackedAgents.map(a => esc(a.name)).join(', ') : t('ackNone') })}</span>
      ${ack.unackedAgents.length ? `<span class="pill red">${t('unackedBy', { names: ack.unackedAgents.map(a => esc(a.name)).join(', ') })}</span>` : ''}
      ${canActAsAgent() && !n.myAck ? `<button class="btn small" onclick="ackNotice(${n.id})">${t('ackButton')}</button>` : ''}
      ${!isAdmin() && n.myAck ? `<span class="pill green">${t('ackDonePill')}</span>` : ''}</div></div>`; }).join('')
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
    toast(r.activated ? t('ackPairingDoneToast') : t('ackToast')); render();
  } catch (e) { toast(errText(e)); }
}


// ---------- smooth fold / unfold ----------
// Folding used to re-render the whole screen (project groups) or snap
// instantly (<details> records/sections), which felt like a refresh and
// lost scroll/open state. Now only the folded part animates in place;
// open <details> keys are remembered so later re-renders (completion
// checks, polling) keep them open. No route/history changes.
const openFoldKeys = new Set();
const foldReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function animateFoldHeight(el, open, onDone) {
  const token = (el._foldToken = (el._foldToken || 0) + 1);
  el._foldAnim?.cancel();
  if (foldReducedMotion() || !el.animate) { onDone?.(); return; }
  const start = open ? 0 : el.offsetHeight;
  const end = open ? el.scrollHeight : 0;
  if (start === end) { onDone?.(); return; }
  el.style.overflow = 'hidden';
  el.style.height = start + 'px';
  const anim = el.animate(
    [{ height: start + 'px', opacity: open ? .35 : 1 },
     { height: end + 'px', opacity: open ? 1 : .35 }],
    { duration: Math.min(380, Math.max(180, Math.abs(end - start) * .35)),
      easing: 'cubic-bezier(.22,.61,.36,1)' });
  el._foldAnim = anim;
  anim.onfinish = () => {
    if (el._foldToken !== token) return;
    el.style.height = ''; el.style.overflow = ''; el._foldAnim = null;
    onDone?.();
  };
}
function ensureFoldBody(details) {
  let body = details.querySelector(':scope > .fold-body');
  if (body) return body;
  body = document.createElement('div');
  body.className = 'fold-body';
  const summary = details.querySelector(':scope > summary');
  let node = summary ? summary.nextSibling : details.firstChild;
  while (node) { const next = node.nextSibling; body.appendChild(node); node = next; }
  details.appendChild(body);
  return body;
}
function setDetailsOpen(details, open, animate = true) {
  details._foldTarget = open;
  const key = details.dataset.foldKey;
  if (key) { if (open) openFoldKeys.add(key); else openFoldKeys.delete(key); }
  const body = ensureFoldBody(details);
  if (!animate || foldReducedMotion()) {
    body._foldAnim?.cancel(); body.style.height = ''; body.style.overflow = '';
    details.open = open; return;
  }
  if (open) {
    details.open = true;
    animateFoldHeight(body, true);
  } else {
    animateFoldHeight(body, false, () => { details.open = false; });
  }
}
document.addEventListener('click', (e) => {
  const summary = e.target.closest?.('summary');
  if (!summary || e.target.closest('a,button,input,select,textarea,label')) return;
  const details = summary.parentElement;
  if (!details || details.tagName !== 'DETAILS') return;
  e.preventDefault();
  setDetailsOpen(details, !(details._foldTarget ?? details.open));
});

// ---------- projects & threads ----------
function goDecisionList() { threadStatus = 'decision'; threadProject = ''; threadTeam = ''; return go('threads'); }
let threadStatus = 'all', threadProject = '', threadTeam = '', showArchivedProjects = false, collapsed = JSON.parse(localStorage.getItem('agentyr-collapsed') || '{}');
async function vThreads() {
  await loadCaches();
  const decisionMode = threadStatus === 'decision';
  const q = new URLSearchParams(); if (threadStatus !== 'all') q.set('status', threadStatus);
  if (threadProject && !decisionMode) q.set('project_id', threadProject);
  if (threadTeam) q.set('team_id', threadTeam);
  const { threads } = await api('/api/threads?' + q);
  const visibleProjects = showArchivedProjects ? projectsCache : activeProjects();
  const roots = visibleProjects.filter(p => !p.parent_id || !visibleProjects.some(x => x.id === p.parent_id));
  const kids = (pid) => visibleProjects.filter(p => p.parent_id === pid);
  const threadRows = (pid) => threads.filter(x => x.project_id === pid).map(x => `
    <div class="threadrow" onclick="go('thread',${x.id})"><div class="grow"><b>${esc(x.title)}</b> ${teamBadge(x)}
      <div class="muted">${richText(x.last_summary || '')} · ${fmtDate(x.updated_at)}</div></div>
      ${assigneeStack(x)}
      ${x.decision_pending ? `<span class="pill red">${t('decisionPendingPill')}</span>` : ''}
      <span class="pill">${threadStatusLabel(x.status)}</span></div>`).join('');
  const decisionRows = () => threads.length ? threads.map(x => {
    const owners = threadAssignees(x);
    return `
    <div class="threadrow decision-row"><div class="grow">
      <button class="decision-row-title" onclick="go('thread',${x.id})"><b>${esc(x.title)}</b></button> ${teamBadge(x)}
      ${x.decision_held ? `<span class="pill amber">${t('decisionHeldPill')}</span>` : `<span class="pill red">${t('decisionPendingPill')}</span>`}
      <div class="muted">${esc(x.project_name || '')}${x.project_name ? ' · ' : ''}${fmtDate(x.updated_at)}${owners.length ? ' · ' + esc(owners.map(a => a.name).join(', ')) : ''}</div>
      ${decisionAskHtml(x)}
      ${isAdmin() ? `<div class="row wrap decision-actions">${decisionButtonsHtml(x.id)}</div>` : ''}
      </div>${assigneeStack(x)}</div>`; }).join('')
    : `<div class="card muted">${t('noDecision')}</div>`;
  const projBlock = (p, depth) => `
    <div class="projhead" style="margin-left:${depth * 22}px">
      <button class="proj-toggle" data-proj-toggle="${p.id}" aria-expanded="${collapsed[p.id] ? 'false' : 'true'}" onclick="toggleProj(${p.id},this)">${collapsed[p.id] ? '▸' : '▾'}</button> ${esc(p.name)}
      ${p.archived_at ? `<span class="pill">${t('projectArchivedPill')}</span>` : ''}
      ${isAdmin() ? `<button class="muted" title="${t('editProjectTitle')}" onclick="editProject(${p.id})">✎</button>
        <button class="muted" title="${t('moveUpTitle')}" onclick="moveProject(${p.id},-1)">↑</button>
        <button class="muted" title="${t('moveDownTitle')}" onclick="moveProject(${p.id},1)">↓</button>
        <button class="muted" title="${t('addSubTitle')}" onclick="addProject(${p.id})">${t('addSubBtn')}</button>` : ''}
    </div>
    <div class="proj-body" data-proj-body="${p.id}"${collapsed[p.id] ? ' hidden' : ''}>
      <div style="margin-left:${depth * 22}px">${threadRows(p.id) || `<p class="muted" style="margin:4px 0 8px">${t('noThreadsInProject')}</p>`}</div>
      ${kids(p.id).map(k => projBlock(k, depth + 1)).join('')}
    </div>`;
  $('#main').innerHTML = `<div class="row"><div class="grow"><h1>${t('menuThreads')}</h1>
    <p class="sub">${t('threadsSub')}</p></div>
    ${isAdmin() ? `<button class="btn light" onclick="addProject(null)">${t('addProjectBtn')}</button>` : ''}
    ${canWrite() ? `<button class="btn" onclick="threadModal()">${t('addThreadBtn')}</button>` : ''}</div>
    <div class="chips">${[['', t('allProjects')], ...visibleProjects.map(p => [String(p.id), p.name])].map(([v, l]) =>
      `<button class="chip proj-chip ${threadProject === v ? 'on' : ''}" onclick="threadProject='${v}';render()">${esc(l)}</button>`).join('')}
      ${projectsCache.some(p => p.archived_at) ? `<button class="chip proj-chip ${showArchivedProjects ? 'on' : ''}" onclick="showArchivedProjects=!showArchivedProjects;render()">${t('showArchivedProjects')}</button>` : ''}</div>
    ${teamFilterHtml(threadTeam, 'threadTeam')}
    <div class="statusfilter">${[['all', t('filterAll')], ['active', t('filterActive')], ['decision', t('filterDecision')], ['done', t('filterDone')], ['archived', t('filterArchived')]].map(([v, l]) =>
      `<button class="${threadStatus === v ? 'on' : ''}" onclick="threadStatus='${v}';if('${v}'==='decision')threadProject='';render()">${l}</button>`).join('')}</div>
    ${decisionMode ? decisionRows()
      : visibleProjects.length ? roots.map(p => projBlock(p, 0)).join('') : `<div class="card muted">${t('noProjects')}</div>`}`;
}
function toggleProj(id, btn) {
  collapsed[id] = !collapsed[id];
  localStorage.setItem('agentyr-collapsed', JSON.stringify(collapsed));
  const body = document.querySelector(`[data-proj-body="${id}"]`);
  const toggle = btn || document.querySelector(`[data-proj-toggle="${id}"]`);
  if (!body) { render(); return; }
  const open = !collapsed[id];
  if (toggle) { toggle.textContent = open ? '▾' : '▸'; toggle.setAttribute('aria-expanded', String(open)); }
  if (open) { body.hidden = false; animateFoldHeight(body, true); }
  else animateFoldHeight(body, false, () => { body.hidden = true; });
}
async function addProject(parentId) {
  const name = prompt(parentId ? t('promptSubProjectName') : t('promptProjectName')); if (!name) return;
  await api('/api/projects', { method: 'POST', body: { name, parentId } }); render();
}
function projectTreeThreadCount(id) {
  const ids = [id];
  for (let i = 0; i < ids.length; i++)
    for (const c of projectsCache.filter(x => x.parent_id === ids[i]))
      if (!ids.includes(c.id)) ids.push(c.id);
  return projectsCache.filter(x => ids.includes(x.id)).reduce((n, x) => n + (x.thread_count || 0), 0);
}
function editProject(id) {
  const p = projectsCache.find(x => x.id === id); if (!p) return;
  modal(`<h2 style="margin-top:0">${t('editProjectTitle')}</h2>
    <label>${t('promptProjectName')}</label><input id="ep-name" value="${esc(p.name)}">
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="saveProject(${p.id})">${t('save')}</button>
      <button class="btn light" onclick="closeModal()">${t('cancel')}</button></div>
    <div class="row wrap" style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border,#e5e5e5)">
      ${p.archived_at
        ? `<button class="btn light small" onclick="unarchiveProjectAction(${p.id})">${t('unarchiveProjectBtn')}</button>`
        : `<button class="btn light small" onclick="archiveProjectAction(${p.id})">${t('archiveProjectBtn')}</button>`}
      <button class="btn light small btn-danger" onclick="deleteProjectAction(${p.id})">${t('deleteProjectBtn')}</button>
    </div>`);
}
async function saveProject(id) {
  const name = $('#ep-name').value.trim(); if (!name) return;
  try { await api('/api/projects/' + id, { method: 'PUT', body: { name } }); closeModal(); render(); }
  catch (e) { toast(errText(e)); }
}
function archiveProjectAction(id) {
  const p = projectsCache.find(x => x.id === id);
  confirmModal(t('archiveProjectConfirm', { name: p.name, n: projectTreeThreadCount(id) }), t('archiveProjectBtn'), async () => {
    try { await api('/api/projects/' + id + '/archive', { method: 'POST', body: {} });
      closeModal(); toast(t('projectArchivedToast')); render(); } catch (e) { toast(errText(e)); }
  });
}
function unarchiveProjectAction(id) {
  const p = projectsCache.find(x => x.id === id);
  confirmModal(t('unarchiveProjectConfirm', { name: p.name }), t('unarchiveProjectBtn'), async () => {
    try { await api('/api/projects/' + id + '/unarchive', { method: 'POST', body: {} });
      closeModal(); toast(t('projectUnarchivedToast')); render(); } catch (e) { toast(errText(e)); }
  });
}
function deleteProjectAction(id) {
  const p = projectsCache.find(x => x.id === id);
  confirmModal(t('deleteProjectConfirm', { name: p.name, n: projectTreeThreadCount(id) }), t('deleteProjectBtn'), async () => {
    try { await api('/api/projects/' + id, { method: 'DELETE' });
      if (threadProject === String(id)) threadProject = '';
      closeModal(); toast(t('projectDeletedToast')); render(); } catch (e) { toast(errText(e)); }
  });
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
    <label>${t('projectLabel')}</label><select id="th-project">${activeProjects().map(p => `<option value="${p.id}">${p.parent_id ? '　└ ' : ''}${esc(p.name)}</option>`).join('')}</select>
    <label>${t('titleLabel')}</label><input id="th-title">
    <label>${t('teamLabel')}</label>${teamSelectHtml('th-team')}
    <label>${t('assigneesLabel')}</label>${assigneeChecks('th-ass')}
    <label>${isAdmin() ? t('instructionBodyLabel') : t('firstReportLabel')}</label><textarea id="th-body"></textarea>
    <div class="row" style="margin-top:14px"><button class="btn" onclick="createThread()">${t('create')}</button>
    <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
}
async function createThread() {
  try { const r = await api('/api/threads', { method: 'POST', body: { projectId: Number($('#th-project').value),
      title: $('#th-title').value, body: $('#th-body').value, teamId: teamSelectValue('th-team'),
      assigneeAgentIds: [...document.querySelectorAll('.th-ass:checked')].map(i => Number(i.value)) } });
    closeModal(); go('thread', r.id); } catch (e) { toast(errText(e)); }
}
let currentThread = null;
let currentEntries = [];
// Only the author edits a record: admin -> own instruction/decision,
// agent -> own report/deliverable. Preview is read-only (canWrite false).
const canEditEntry = (e) => canWrite() && (isAdmin()
  ? !e.author_agent_id && ['instruction', 'decision'].includes(e.kind)
  : e.author_agent_id === myAgent()?.id && ['report', 'deliverable'].includes(e.kind));
// Deleting follows the same author-only rule as editing. A thread can be
// deleted by the admin or by the agent who created it.
const canDeleteEntry = canEditEntry;
const canDeleteThread = (x) => canWrite() &&
  (isAdmin() || x.created_by_agent_id === myAgent()?.id);
function deleteEntry(threadId, entryId) {
  confirmModal(t('deleteEntryConfirm'), t('delete'), async () => {
    try {
      await api(`/api/threads/${threadId}/entries/${entryId}`, { method: 'DELETE' });
      closeModal(); toast(t('entryDeletedToast')); render();
    } catch (e) { toast(errText(e)); }
  });
}
function deleteThread(id) {
  const x = currentThread && currentThread.id === id ? currentThread : null;
  if (!x || !canDeleteThread(x)) return;
  confirmModal(t('deleteThreadConfirm', { title: x.title }), t('deleteThreadBtn'), async () => {
    try {
      await api('/api/threads/' + id, { method: 'DELETE' });
      closeModal(); toast(t('threadDeletedToast')); go('threads');
    } catch (e) { toast(errText(e)); }
  });
}
function editEntry(threadId, entryId) {
  const e = currentEntries.find(x => x.id === entryId);
  if (!e || !canEditEntry(e)) return;
  modal(`<h2 style="margin-top:0">${t('editRecordTitle')}</h2>
    <p class="muted">${kindLabel(e.kind)} · ${esc(e.author)} · ${fmtDate(e.created_at)}${e.edited_at ? ' · ' + t('editedLabel', { when: fmtDate(e.edited_at) }) : ''}</p>
    <label>${isAdmin() ? t('summaryLabelAdmin') : t('summaryLabelAgent')}</label>
    <input id="ee-summary" value="${esc(e.summary || '')}" placeholder="${t('summaryPh')}">
    <label>${isAdmin() ? t('adminRecordBodyLabel') : t('bodyLabel')}</label>
    <textarea id="ee-body" style="min-height:140px">${esc(e.body || '')}</textarea>${magicBtn('ee-body')}
    <label>${t('linkLabel')}</label><input id="ee-url" value="${esc(e.url || '')}" placeholder="https://">
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="saveEntryEdit(${threadId},${entryId})">${t('save')}</button>
      <button class="btn light" onclick="closeModal()">${t('cancel')}</button></div>`);
}
async function saveEntryEdit(threadId, entryId) {
  try {
    await api(`/api/threads/${threadId}/entries/${entryId}`, { method: 'PUT', body: {
      summary: $('#ee-summary').value, body: $('#ee-body').value, url: $('#ee-url').value } });
    closeModal(); toast(t('entryEditedToast')); render();
  } catch (e) { toast(errText(e)); }
}
function editThread(id) {
  const x = currentThread && currentThread.id === id ? currentThread : null;
  if (!x || !isAdmin()) return;
  const projectOptions = projectsCache.filter(p => !p.archived_at || p.id === x.project_id);
  modal(`<h2 style="margin-top:0">${t('editThreadTitle')}</h2>
    <label>${t('titleLabel')}</label><input id="et-title" value="${esc(x.title)}">
    <label>${t('projectLabel')}</label><select id="et-project">
      ${projectOptions.map(p => `<option value="${p.id}" ${p.id === x.project_id ? 'selected' : ''}>${p.parent_id ? '　└ ' : ''}${esc(p.name)}${p.archived_at ? ' (' + t('projectArchivedPill') + ')' : ''}</option>`).join('')}</select>
    <label>${t('threadStatusField')}</label><select id="et-status">
      ${['active', 'done', 'archived'].map(st => `<option value="${st}" ${st === x.status ? 'selected' : ''}>${threadStatusLabel(st)}</option>`).join('')}</select>
    <label>${t('teamLabel')}</label>${teamSelectHtml('et-team', x.teamId ?? x.team_id ?? null)}
    <label>${t('assigneesLabel')}</label>${assigneeChecks('et-ass', x.assigneeAgentIds || threadAssignees(x).map(a => a.id))}
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="saveThreadEdit(${x.id})">${t('save')}</button>
      <button class="btn light" onclick="closeModal()">${t('cancel')}</button></div>`);
}
async function saveThreadEdit(id) {
  const title = $('#et-title').value.trim(); if (!title) return;
  try {
    await api('/api/threads/' + id, { method: 'PUT', body: { title,
      projectId: Number($('#et-project').value), status: $('#et-status').value, teamId: teamSelectValue('et-team'),
      assigneeAgentIds: [...document.querySelectorAll('.et-ass:checked')].map(i => Number(i.value)) } });
    closeModal(); toast(t('threadSavedToast')); render();
  } catch (e) { toast(errText(e)); }
}
function editThreadTeam(id) {
  const x = currentThread && currentThread.id === id ? currentThread : null;
  if (!x) return;
  modal(`<h2 style="margin-top:0">${t('teamLabel')}</h2>
    <label>${t('teamLabel')}</label>${teamSelectHtml('ett-team', x.teamId ?? x.team_id ?? null)}
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="saveThreadTeam(${x.id})">${t('save')}</button>
      <button class="btn light" onclick="closeModal()">${t('cancel')}</button></div>`);
}
async function saveThreadTeam(id) {
  try {
    await api('/api/threads/' + id, { method: 'PUT', body: { teamId: teamSelectValue('ett-team') } });
    closeModal(); toast(t('threadSavedToast')); render();
  } catch (e) { toast(errText(e)); }
}
async function vThreadDetail() {
  await loadCaches();
  // Direct record link: #/thread/5/39 opens thread 5 at record 39.
  const [tidPart, entryPart] = String(viewArg ?? '').split('/');
  const focusEntryId = /^\d+$/.test(entryPart || '') ? Number(entryPart) : null;
  let detail;
  try { detail = await api('/api/threads/' + tidPart); }
  catch (e) {
    if (e.status !== 404) throw e;
    currentThread = null; currentEntries = [];
    $('#main').innerHTML = `<button class="btn light small back-btn" onclick="go('threads')">${t('backToList')}</button>
      <div class="card" style="margin-top:14px"><b>${t('threadGoneTitle')}</b>
      <p class="muted">${t('threadGoneBody')}</p></div>`;
    return;
  }
  const { thread: x, entries, backlinks } = detail;
  currentThread = x; currentEntries = entries;
  $('#main').innerHTML = `<button class="btn light small back-btn" onclick="go('threads')">${t('backToList')}</button>
    <h1 style="margin-top:14px">${esc(x.title)}</h1>
    <p class="sub">${esc(x.project_name || '')} · ${threadStatusLabel(x.status)} ${teamBadge(x)}
      ${x.decision_pending ? ` · <span class="pill ${x.decision_held ? 'amber' : 'red'}">${t(x.decision_held ? 'decisionHeldPill' : 'decisionPendingPill')}</span>` : ''}</p>
    ${x.decision_pending ? `<div class="card decision-banner">${decisionAskHtml(x, entries)}
      ${isAdmin() ? `<div class="row wrap decision-actions">${decisionButtonsHtml(x.id)}</div>` : ''}</div>` : ''}
    ${threadAssignees(x).length ? `<div class="chips" style="margin-bottom:10px;justify-content:flex-start">${assigneeChips(x)}</div>` : ''}
    ${canWrite() ? `<div class="row wrap">
      ${isAdmin() ? `<button class="btn light small" onclick="editThread(${x.id})">${t('editThreadTitle')}</button>`
        : `<button class="btn light small" onclick="editThreadTeam(${x.id})">${t('teamLabel')}</button>`}
      ${!x.decision_pending ? `<button class="btn light small" onclick="flagDecisionModal(${x.id})">${t('flagDecisionBtn')}</button>` : ''}
      <button class="btn light small" onclick="setThreadStatus(${x.id},'done')">${t('markDoneBtn')}</button>
      <button class="btn light small" onclick="setThreadStatus(${x.id},'archived')">${t('archiveBtn')}</button>
      <button class="btn light small" onclick="setThreadStatus(${x.id},'active')">${t('markActiveBtn')}</button>
      ${canDeleteThread(x) ? `<button class="btn light small btn-danger" onclick="deleteThread(${x.id})">${t('deleteThreadBtn')}</button>` : ''}</div>` : ''}
    <div class="thread-timeline${entries.length > 1 || canWrite() ? ' has-next' : ''}">
    ${entries.map((e, i) => { const headline = e.summary || (e.body || '').split('\n')[0].slice(0, 120);
      const expandable = (e.body && e.body !== headline) || e.url;
      const authorAvatar = e.author_agent_id
        ? (agentById(e.author_agent_id)?.avatar || 'mascot')
        : (isAdmin() ? me.avatar : (me.adminAvatar || 'person'));
      const quoteAuthor = e.reply_to_author || entries.find(o => o.id === e.reply_to_entry_id)?.author || '';
      const quoteSummary = e.reply_to_summary || entries.find(o => o.id === e.reply_to_entry_id)?.summary || '';
      return `<div class="entry ${e.kind}${e.completed_at ? ' completed' : ''}${i === 0 ? ' entry-first' : ' entry-reply'}${i === 1 ? ' entry-reply-first' : ''}" data-entry-id="${e.id}">
      <span class="entry-avatar" title="${esc(e.author)}">${avatarSvg(authorAvatar)}</span>
      <div class="entry-body">
      <div class="kind row wrap" style="align-items:center;gap:8px"><span>${kindLabel(e.kind)} · ${esc(e.author)} · <span class="muted">${fmtDate(e.created_at)}${e.edited_at ? ' · ' + t('editedLabel', { when: fmtDate(e.edited_at) }) : ''}</span></span>
      ${e.completed_at ? `<span class="pill green">✓ ${t('entryCompletedLabel', { name: esc(e.completed_by || ''), when: fmtDate(e.completed_at) })}</span>` : ''}
      ${canWrite() ? (e.completed_at
        ? `<button class="btn light small" onclick="toggleEntryComplete(${x.id},${e.id},false)">${t('entryUncompleteBtn')}</button>`
        : `<button class="btn light small" onclick="openEntryCompleteForm(${x.id},${e.id},this)">${t('entryCompleteBtn')}</button>`) : ''}
      ${canEditEntry(e) ? `<button class="btn light small" onclick="editEntry(${x.id},${e.id})">${t('edit')}</button>` : ''}
      ${canDeleteEntry(e) ? `<button class="btn light small btn-danger" onclick="deleteEntry(${x.id},${e.id})">${t('delete')}</button>` : ''}</div>
      ${e.reply_to_entry_id ? `<div class="entry-quote" onclick="scrollToEntry(${e.reply_to_entry_id})" title="${esc(quoteSummary)}"><span class="muted">↩ ${t('entryQuoteLabel', { author: esc(quoteAuthor) })}</span>${quoteSummary ? ` · ${richText(quoteSummary)}` : ''}</div>` : ''}
      ${expandable
        ? `<details class="entry-fold" data-fold-key="entry:${x.id}:${e.id}"${openFoldKeys.has(`entry:${x.id}:${e.id}`) ? ' open' : ''}><summary>${richText(headline)}</summary>
            ${e.body ? `<div class="full">${mdHtml(e.body)}</div>` : ''}
            ${e.url ? `<div><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.url)}</a></div>` : ''}</details>`
        : `<div style="margin-top:4px"><b>${richText(headline)}</b></div>`}
      </div>
    </div>`; }).join('') || `<p class="muted thread-empty">${t('noEntries')}</p>`}
    ${canWrite() ? `<div class="thread-compose-row${entries.length ? ' entry-reply' : ''}${entries.length === 1 ? ' entry-reply-first' : ''}">
      <span class="entry-avatar compose-avatar">${avatarSvg(isAdmin() ? me.avatar : (me.agent?.avatar || 'mascot'))}</span>
      ${isAdmin()
      ? `<div class="card thread-compose"><b>${t('addAdminRecord')}</b>
        <label>${t('kindLabel')}</label><select id="en-kind">
          <option value="instruction">${t('kindInstructionOpt')}</option><option value="decision">${t('kindDecisionOpt')}</option></select>
        <label>${t('adminRecordBodyLabel')}</label><textarea id="en-body"></textarea>${magicBtn('en-body')}
        <label>${t('linkLabel')}</label><input id="en-url" placeholder="https://">
        <button class="btn" style="margin-top:12px" onclick="postEntry(${x.id})">${t('postRecord')}</button></div>`
      : `<div class="card thread-compose"><b>${t('addAgentRecord')}</b>
        <label>${t('kindLabel')}</label><select id="en-kind">
          <option value="report">${t('kindReportOpt')}</option><option value="deliverable">${t('kindDeliverableOpt')}</option></select>
        <label>${t('summaryLabelAgent')}</label><input id="en-summary" placeholder="${t('summaryPh')}">
        <label>${t('bodyLabel')}</label><textarea id="en-body"></textarea>${magicBtn('en-body')}
        <label>${t('linkLabel')}</label><input id="en-url" placeholder="https://">
        <button class="btn" style="margin-top:12px" onclick="postEntry(${x.id})">${t('postRecord')}</button></div>`}
    </div>` : ''}
    </div>
    ${backlinksHtml(backlinks)}`;
  if (focusEntryId) requestAnimationFrame(() => scrollToEntry(focusEntryId));
}
async function toggleEntryComplete(threadId, entryId, completed) {
  try { await api(`/api/threads/${threadId}/entries/${entryId}/complete`,
      { method: 'POST', body: { completed } });
    toast(t(completed ? 'entryCompletedToast' : 'entryUncompletedToast')); render();
  } catch (e) { toast(errText(e)); }
}
// Checking a record done opens a small inline opinion box in place. The
// opinion is optional: empty = check only. With text, the opinion continues
// the thread as a new record at the bottom (quoting this one) — it is not
// a comment attached to the completed record; mentions inside it notify.
function openEntryCompleteForm(threadId, entryId, btn) {
  const existing = document.getElementById('entry-complete-form-' + entryId);
  if (existing) { existing.querySelector('textarea')?.focus(); return; }
  document.querySelectorAll('.entry-complete-form').forEach(el => el.remove());
  const body = btn.closest('.entry')?.querySelector('.entry-body');
  if (!body) return;
  body.insertAdjacentHTML('beforeend', `<div class="entry-complete-form" id="entry-complete-form-${entryId}">
    <label for="entry-complete-comment-${entryId}" style="margin-top:0">${t('entryCompleteCommentLabel')}</label>
    <textarea id="entry-complete-comment-${entryId}" placeholder="${t('entryCompleteCommentPh')}"
      onkeydown="entryCompleteKey(event,${threadId},${entryId})"></textarea>
    <div class="row wrap" style="margin-top:10px">
      <button class="btn small" onclick="submitEntryComplete(${threadId},${entryId})">${t('entryCompleteBtn')}</button>
      <button class="btn light small" onclick="closeEntryCompleteForm(${entryId})">${t('cancel')}</button>
    </div></div>`);
  document.getElementById('entry-complete-comment-' + entryId)?.focus();
}
function closeEntryCompleteForm(entryId) {
  document.getElementById('entry-complete-form-' + entryId)?.remove();
}
function entryCompleteKey(ev, threadId, entryId) {
  if (ev.key === 'Escape') closeEntryCompleteForm(entryId);
  else if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) submitEntryComplete(threadId, entryId);
}
async function submitEntryComplete(threadId, entryId) {
  const comment = document.getElementById('entry-complete-comment-' + entryId)?.value.trim() || '';
  try {
    await api(`/api/threads/${threadId}/entries/${entryId}/complete`,
      { method: 'POST', body: comment ? { completed: true, comment } : { completed: true } });
    toast(t(comment ? 'entryCompleteCommentToast' : 'entryCompletedToast')); render();
  } catch (e) { toast(errText(e)); }
}
function scrollToEntry(entryId) {
  const el = document.querySelector(`[data-entry-id="${entryId}"]`);
  if (!el) return;
  const fold = el.querySelector('details.entry-fold'); if (fold) setDetailsOpen(fold, true, false);
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.classList.add('highlight');
  setTimeout(() => el.classList.remove('highlight'), 1600);
}
// Decision-pending, one glance: what must be decided (the agent's one-line
// question, falling back to the latest report summary, then the title),
// then the four admin buttons. Shared by dashboard, decision list, detail.
function decisionQuestionOf(x, entries) {
  const q = String(x.decision_question || '').trim();
  if (q) return q;
  const last = entries && entries.length ? entries[entries.length - 1] : null;
  return String(x.last_summary || last?.summary || x.title || '').trim();
}
function decisionAskHtml(x, entries) {
  const q = decisionQuestionOf(x, entries);
  return `<div class="decision-ask"><b>${t('decisionNeededLine', { q: esc(q) })}</b>
    <span class="muted">${t('decisionAskHow')}</span></div>`;
}
function decisionButtonsHtml(id) {
  return `<button class="btn decision-btn" onclick="decideThread(${id},'approve')">${t('decideApprove')}</button>
    <button class="btn light decision-btn" onclick="decideThread(${id},'hold')">${t('decideHold')}</button>
    <button class="btn light decision-btn btn-danger" onclick="decideThread(${id},'reject')">${t('decideReject')}</button>
    <button class="btn light decision-btn" onclick="decisionCommentModal(${id})">${t('decideComment')}</button>`;
}
async function decideThread(id, action, comment) {
  try {
    await api(`/api/threads/${id}/decide`, { method: 'POST',
      body: comment ? { action, comment } : { action } });
    toast(t({ approve: 'decideApproveToast', hold: 'decideHoldToast',
      reject: 'decideRejectToast', comment: 'decideCommentToast' }[action]));
    render();
  } catch (e) { toast(errText(e)); }
}
function decisionCommentModal(id) {
  modal(`<h2 style="margin-top:0">${t('decisionCommentTitle')}</h2>
    <label>${t('decisionCommentLabel')}</label>
    <textarea id="dc-opinion" placeholder="${t('decisionCommentPh')}"></textarea>${magicBtn('dc-opinion')}
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="saveDecisionComment(${id})">${t('decideComment')}</button>
      <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
  setTimeout(() => $('#dc-opinion')?.focus(), 50);
}
async function saveDecisionComment(id) {
  const comment = $('#dc-opinion').value.trim();
  if (!comment) { $('#dc-opinion').focus(); return; }
  closeModal();
  await decideThread(id, 'comment', comment);
}
function flagDecisionModal(id) {
  modal(`<h2 style="margin-top:0">${t('flagDecisionTitle')}</h2>
    <label>${t('flagDecisionQuestionLabel')}</label>
    <input id="fd-question" placeholder="${t('flagDecisionQuestionPh')}">
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="submitFlagDecision(${id})">${t('flagDecisionBtn')}</button>
      <button class="btn light" onclick="closeModal()">${t('close')}</button></div>`);
  setTimeout(() => $('#fd-question')?.focus(), 50);
}
async function submitFlagDecision(id) {
  const question = $('#fd-question').value.trim();
  if (!question) { $('#fd-question').focus(); return; }
  try {
    await api(`/api/threads/${id}/flag-decision`, { method: 'POST', body: { question } });
    closeModal(); toast(t('flaggedToast')); render();
  } catch (e) { toast(errText(e)); }
}
async function setThreadStatus(id, status) { await api('/api/threads/' + id, { method: 'PUT', body: { status } }); render(); }
async function postEntry(id) {
  try { await api(`/api/threads/${id}/entries`, { method: 'POST', body: { kind: $('#en-kind').value,
      summary: $('#en-summary')?.value || '', body: $('#en-body').value, url: $('#en-url').value } });
    toast(t('recordedToast')); render(); } catch (e) { toast(errText(e)); }
}

// ---------- meetings: chat rooms ----------
let meetingRoomId = null, meetingPollTimer = null, meetingHeartbeatTimer = null;
let meetingStream = null, meetingSending = false;
let meetingMessagesCache = [], meetingDetailCache = null;
function stopMeetingRoomTimers() {
  if (meetingPollTimer) clearInterval(meetingPollTimer);
  if (meetingHeartbeatTimer) clearInterval(meetingHeartbeatTimer);
  meetingPollTimer = null; meetingHeartbeatTimer = null;
  if (meetingStream) { meetingStream.close(); meetingStream = null; }
}
function stopMeetingStreamOnly() {
  if (meetingStream) { meetingStream.close(); meetingStream = null; }
}
const dedupeMeetingMessages = (list) => {
  const seen = new Set();
  return (list || []).filter(x => !seen.has(x.id) && seen.add(x.id));
};
function leaveMeetingRoom(id) {
  stopMeetingRoomTimers();
  if (!id || me?.preview) return;
  // keepalive so the leave mark lands even while navigating away; presence
  // also lapses to "left" on its own when heartbeats stop.
  fetch(`/api/meetings/${id}/leave`, { method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json', 'x-agentyr-mode': viewMode }, body: '{}' }).catch(() => {});
  if (String(meetingRoomId) === String(id)) meetingRoomId = null;
}
window.addEventListener('pagehide', () => {
  if (view === 'meeting' && viewArg) leaveMeetingRoom(viewArg);
});
// datetime-local value in the browser's local timezone (YYYY-MM-DDTHH:mm),
// so the meeting form starts pre-filled with "now" and the admin just edits.
const localDateTimeValue = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
const meetingStateLabel = (state) => ({
  scheduled: t('meetingStateScheduled'), live: t('meetingStateLive'), ended: t('meetingStateEnded'),
}[state] || state);
const meetingStatePill = (m) => `<span class="pill ${m.state === 'live' ? 'green' : m.state === 'ended' ? '' : 'amber'}">${meetingStateLabel(m.state)}</span>`;
const presenceLabel = (presence) => ({
  online: t('presenceOnline'), left: t('presenceLeft'), 'not-joined': t('presenceNotJoined'),
}[presence] || presence);
const presenceDot = (presence) => `<i class="presence ${presence === 'online' ? 'active' : presence === 'left' ? 'delayed' : 'pending'}"></i>`;
function meetingAttendeeChips(m) {
  const admin = m.adminPresence || {};
  return `<span class="attchip ${admin.presence === 'online' ? 'yes' : ''}">${avatarSvg(admin.avatar || 'person')}${esc(admin.name || t('adminParticipant'))} · ${presenceLabel(admin.presence)}</span>` +
    m.attendees.map(a => `<span class="attchip ${a.presence === 'online' ? 'yes' : ''}">${avatarSvg(a.avatar)}${esc(a.name)} ${a.attended ? t('attendedPill') : t('waitingPill')} · ${presenceLabel(a.presence)}</span>`).join('');
}
let meetingTeam = '';
async function vMeetings() {
  await loadCaches();
  const { meetings } = await api('/api/meetings' + (meetingTeam ? '?team_id=' + meetingTeam : ''));
  $('#main').innerHTML = `<h1>${t('railMeetings')}</h1><p class="sub">${t('meetingsSub')}</p>
    ${isAdmin() ? `<div class="card"><b>${t('newMeeting')}</b>
      <label>${t('titleLabel')}</label><input id="mt-title">
      <label>${t('meetingAtLabel')}</label><input id="mt-at" type="datetime-local" value="${localDateTimeValue()}">
      <label>${t('topicLabel')}</label><textarea id="mt-topic"></textarea>
      <label>${t('teamLabel')}</label><select id="mt-team" onchange="applyMeetingTeamPreset(this.value)"><option value="">${t('teamNone')}</option>${
        teamsCache.map(tm => `<option value="${tm.id}">${esc(tm.name)}</option>`).join('')}</select>
      <label>${t('attendeesLabel')} <button type="button" class="btn light small" onclick="toggleAllAttendees()">${t('toggleAllAttendees')}</button></label><div class="chips">${agentsCache.map(a =>
        `<label class="attchip" style="cursor:pointer"><input type="checkbox" class="mt-att" value="${a.id}" style="width:auto" ${a.status === 'active' ? 'checked' : ''}>${avatarSvg(a.avatar)}${esc(a.name)}</label>`).join('') || `<span class="muted">${t('noAgentsShort')}</span>`}</div>
      <button class="btn" style="margin-top:12px" onclick="createMeeting()">${t('createMeetingBtn')}</button></div>` : ''}
    ${teamFilterHtml(meetingTeam, 'meetingTeam')}
    ${meetings.length ? meetings.map(m => `<div class="card meeting-list-card" data-magic="meeting:${m.id}" onclick="go('meeting',${m.id})">
      <div class="row wrap"><b class="grow">${esc(m.title)}</b>${teamBadge(m)}${meetingStatePill(m)}
        ${m.unreadCount ? `<span class="pill red">${t('unreadMessages', { n: m.unreadCount })}</span>` : ''}
        <span class="pill">${fmtDate(m.meeting_at)}</span></div>
      ${m.topic ? `<div class="richbody">${mdHtml(m.topic)}</div>` : ''}
      <div class="chips">${meetingAttendeeChips(m) || `<span class="muted">${t('noAttendees')}</span>`}</div>
      <div class="row wrap" style="margin-top:10px">
        <span class="muted">${t('onlineCount', { n: m.onlineCount || 0 })} · ${t('chatTitle')} ${m.messageCount || 0}</span>
        ${m.lastMessage ? `<span class="muted grow">${esc(m.lastMessage.author)}: ${esc(m.lastMessage.summary || m.lastMessage.body)}</span>` : '<span class="grow"></span>'}
        <button class="btn small" onclick="event.stopPropagation();go('meeting',${m.id})">${t('enterRoom')}</button>
      </div>
    </div>`).join('') : `<div class="card muted">${t('noMeetings')}</div>`}`;
}
function applyMeetingTeamPreset(teamId) {
  const team = teamsCache.find(tm => String(tm.id) === String(teamId));
  if (!team) return;
  const ids = new Set([team.leader?.id, ...team.slots.flatMap(sl => (sl.agents?.length ? sl.agents : [sl.agent]).map(a => a?.id))].filter(Boolean));
  document.querySelectorAll('.mt-att').forEach(b => { b.checked = ids.has(Number(b.value)); });
}
function toggleAllAttendees() {
  const boxes = [...document.querySelectorAll('.mt-att')];
  const target = !boxes.every(b => b.checked);
  boxes.forEach(b => { b.checked = target; });
}
async function createMeeting() {
  try { const r = await api('/api/meetings', { method: 'POST', body: { title: $('#mt-title').value,
      meetingAt: new Date($('#mt-at').value).toISOString(), topic: $('#mt-topic').value, teamId: teamSelectValue('mt-team'),
      attendeeAgentIds: [...document.querySelectorAll('.mt-att:checked')].map(i => Number(i.value)) } });
    toast(t('meetingCreatedToast')); go('meeting', r.id); } catch (e) { toast(errText(e)); }
}
function meetingMessageHtml(x) {
  const mine = isAdmin() ? !x.authorAgentId : x.authorAgentId === myAgent()?.id;
  return `<div class="chat-msg ${mine ? 'mine' : ''} ${x.kind === 'decision' ? 'decision' : ''}">
    <span class="chat-avatar">${avatarSvg(x.authorAvatar || 'person')}</span>
    <div class="chat-bubble">
      <div class="chat-meta"><b>${esc(x.author)}</b>${x.authorHandle ? `<span class="muted">@${esc(x.authorHandle)}</span>` : ''}
        ${x.kind === 'decision' ? `<span class="pill dark">${t('kindDecision')}</span>` : ''}
        <span class="muted">${fmtDate(x.createdAt)}</span></div>
      ${x.kind === 'decision' && x.summary ? `<b>${esc(x.summary)}</b>` : ''}
      <div class="richbody chat-body">${mdHtml(x.body)}</div>
      ${x.threadId ? `<button class="dash-open-thread" onclick="go('thread',${x.threadId})">${esc(x.threadTitle || '')} →</button>` : ''}
    </div></div>`;
}
function renderMeetingMessages(scroll = false) {
  const el = $('#meeting-messages'); if (!el) return;
  const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
  el.innerHTML = meetingMessagesCache.length
    ? meetingMessagesCache.map(meetingMessageHtml).join('')
    : `<p class="muted">${t('chatEmpty')}</p>`;
  if (scroll || nearBottom) el.scrollTop = el.scrollHeight;
}
function renderMeetingSide(detail) {
  const m = detail.meeting;
  const att = $('#meeting-attendees');
  if (att) att.innerHTML = meetingAttendeeChips(m);
  const online = $('#meeting-online');
  if (online) online.textContent = t('onlineCount', { n: m.onlineCount || 0 });
  const state = $('#meeting-state');
  if (state) state.innerHTML = meetingStatePill(m);
  const dec = $('#meeting-decisions');
  if (dec) dec.innerHTML = detail.decisions.length
    ? detail.decisions.map(x => `<div class="meeting-decision"><b>${esc(x.summary)}</b>
        ${x.body && x.body !== x.summary ? `<div class="richbody">${mdHtml(x.body)}</div>` : ''}
        <div class="muted">${esc(x.author)} · ${fmtDate(x.createdAt)}</div>
        ${x.threadId ? `<button class="dash-open-thread" onclick="go('thread',${x.threadId})">${esc(x.threadTitle || '')} →</button>` : ''}</div>`).join('')
    : `<p class="muted">${t('noDecisions')}</p>`;
}
async function refreshMeetingRoom(id) {
  if (view !== 'meeting' || String(viewArg) !== String(id)) return;
  try {
    const detail = await api('/api/meetings/' + id);
    if (view !== 'meeting' || String(viewArg) !== String(id)) return;
    const wasEnded = meetingDetailCache?.meeting?.state === 'ended';
    meetingDetailCache = detail;
    meetingMessagesCache = dedupeMeetingMessages(detail.messages);
    renderMeetingMessages();
    renderMeetingSide(detail);
    // State flips (scheduled -> live, admin ends it) change the whole room
    // (composer on/off, finalized minutes), so re-render once on change.
    if ((detail.meeting.state === 'ended') !== wasEnded) render();
  } catch {}
}
async function vMeetingRoom() {
  await loadCaches();
  const detail = await api('/api/meetings/' + viewArg);
  meetingDetailCache = detail;
  meetingMessagesCache = dedupeMeetingMessages(detail.messages);
  meetingRoomId = detail.meeting.id;
  const m = detail.meeting;
  const ended = m.state === 'ended';
  $('#main').innerHTML = `<button class="btn light small back-btn" onclick="go('meetings')">${t('backToList')}</button>
    <div class="row wrap" style="margin-top:14px">
      <div class="grow"><h1>${esc(m.title)} ${teamBadge(m)}</h1>
        <p class="sub">${fmtDate(m.meeting_at)} · <span id="meeting-state">${meetingStatePill(m)}</span>
          · <span id="meeting-online">${t('onlineCount', { n: m.onlineCount || 0 })}</span></p></div>
      ${detail.canAttend ? `<button class="btn" onclick="attendMeeting(${m.id})">${t('attendCheckBtn')}</button>` : ''}
      ${detail.myAttendance?.attended ? `<span class="pill green">${t('attendedPill')}</span>` : ''}
      ${isAdmin() && !ended ? `<button class="btn light btn-danger" onclick="endMeeting(${m.id})">${t('endMeetingBtn')}</button>` : ''}
    </div>
    ${ended ? `<div class="card white"><b>${t('meetingEndedNote')}</b></div>`
      : `<p class="sub">${t('stayUntilEnd')} ${t('presenceNote')}</p>`}
    <div class="meeting-room">
      <section class="card meeting-chat-card" data-magic="meeting:${m.id}">
        <div class="dash-card-head"><h2>${t('chatTitle')}</h2><span class="pill">${t('meetingRoom')}</span></div>
        <div id="meeting-messages" class="meeting-messages"></div>
        ${detail.canChat ? `<div class="meeting-composer">
            <textarea id="meeting-input" placeholder="${t('chatPh')}"
              onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){event.preventDefault();sendMeetingMessage(${m.id})}"></textarea>
            <button class="btn" onclick="sendMeetingMessage(${m.id})">${t('sendMessage')}</button>
          </div>${magicBtn('meeting-input')}`
          : ended ? '' : `<p class="muted">${me.preview ? t('previewBody') : t('notAttendeeNote')}</p>`}
      </section>
      <aside class="meeting-side">
        <section class="card">
          <h2 style="margin-top:0">${t('agendaLabel')}</h2>
          ${m.topic ? `<div class="richbody">${mdHtml(m.topic)}</div>` : `<p class="muted">-</p>`}
          <h2>${t('attendeesPresence')}</h2>
          <div id="meeting-attendees" class="chips">${meetingAttendeeChips(m)}</div>
        </section>
        <section class="card">
          <h2 style="margin-top:0">${t('decisionsTitle')}</h2>
          <div id="meeting-decisions"></div>
          ${isAdmin() && !ended ? `<label>${t('decisionSummaryLabel')}</label><input id="md-summary" placeholder="${t('summaryPh')}">
            <label>${t('decisionBodyLabel')}</label><textarea id="md-body"></textarea>${magicBtn('md-body')}
            <label>${t('decisionThreadLabel')}</label><select id="md-thread">
              <option value="">${t('decisionThreadNone')}</option>
              ${detail.decisionPendingThreads.map(x => `<option value="${x.id}">${esc(x.project_name ? x.project_name + ' / ' : '')}${esc(x.title)}</option>`).join('')}
            </select>
            <button class="btn" style="margin-top:12px" onclick="recordMeetingDecision(${m.id})">${t('recordMeetingDecision')}</button>` : ''}
        </section>
        ${m.minutes ? `<section class="card">
          <h2 style="margin-top:0">${m.minutes_finalized_at ? t('minutesFinalized') : t('legacyMinutes')}</h2>
          <div class="richbody meeting-minutes">${mdHtml(m.minutes)}</div>
        </section>` : ''}
        <section class="card"><div data-backlinks="meeting:${m.id}"></div></section>
      </aside>
    </div>`;
  renderMeetingMessages(true);
  renderMeetingSide(detail);
  if (!ended && !me.preview) {
    stopMeetingRoomTimers(); // re-renders must not stack timers/streams
    // Web presence: heartbeat keeps this browser shown as connected until
    // the admin ends the meeting; polling brings new messages in.
    meetingHeartbeatTimer = setInterval(async () => {
      if (view !== 'meeting' || String(viewArg) !== String(m.id)) return stopMeetingRoomTimers();
      try {
        const r = await api(`/api/meetings/${m.id}/presence`, { method: 'POST', body: {} });
        if (meetingDetailCache) { meetingDetailCache.meeting = r.meeting; renderMeetingSide(meetingDetailCache); }
      } catch {}
    }, 15000);
    meetingPollTimer = setInterval(() => refreshMeetingRoom(m.id), 10000);
    // Live stream: new messages land instantly; the 10s poll stays as a
    // fallback if the stream drops (EventSource also auto-reconnects).
    stopMeetingStreamOnly();
    try {
      meetingStream = new EventSource(`/api/meetings/${m.id}/stream?mode=${viewMode}`);
      meetingStream.addEventListener('message', (e) => {
        if (view !== 'meeting' || String(viewArg) !== String(m.id)) return;
        try {
          const { message } = JSON.parse(e.data);
          if (message && !meetingMessagesCache.some(x => x.id === message.id)) {
            meetingMessagesCache.push(message);
            renderMeetingMessages();
          }
        } catch {}
      });
      meetingStream.addEventListener('ended', () => refreshMeetingRoom(m.id));
    } catch { meetingStream = null; }
  }
}
async function attendMeeting(id) {
  try { await api(`/api/meetings/${id}/attend`, { method: 'POST' });
    toast(t('attendDoneToast')); render(); } catch (e) { toast(errText(e)); }
}
async function sendMeetingMessage(id) {
  // One compose, one send: a double-fired Enter (IME composition), a double
  // click, or Enter+click together must not post twice. The input clears
  // immediately and a clientMsgId lets the server dedupe any retry.
  if (meetingSending) return;
  const input = $('#meeting-input');
  const body = input.value.trim(); if (!body) return;
  meetingSending = true;
  input.value = '';
  const clientMsgId = (crypto.randomUUID ? crypto.randomUUID()
    : Date.now() + '-' + Math.random().toString(36).slice(2));
  try {
    const r = await api(`/api/meetings/${id}/messages`,
      { method: 'POST', body: { body, clientMsgId } });
    if (!meetingMessagesCache.some(x => x.id === r.message.id)) meetingMessagesCache.push(r.message);
    renderMeetingMessages(true);
    input.focus();
  } catch (e) {
    if (!input.value) input.value = body;
    toast(errText(e));
  } finally { meetingSending = false; }
}
async function recordMeetingDecision(id) {
  try {
    await api(`/api/meetings/${id}/decisions`, { method: 'POST', body: {
      summary: $('#md-summary').value, body: $('#md-body').value,
      threadId: $('#md-thread').value ? Number($('#md-thread').value) : null } });
    toast(t('decisionRecordedToast')); render();
  } catch (e) { toast(errText(e)); }
}
function endMeeting(id) {
  confirmModal(t('endMeetingConfirm'), t('endMeetingBtn'), async () => {
    try {
      await api(`/api/meetings/${id}/end`, { method: 'POST', body: {} });
      closeModal(); toast(t('meetingEndedToast')); render();
    } catch (e) { toast(errText(e)); }
  });
}
async function saveMinutes(id) { await api('/api/meetings/' + id, { method: 'PUT', body: { minutes: $('#minutes-' + id).value } }); toast(t('minutesSavedToast')); }

// ---------- wiki ----------
// Shared doc (공용 문서): pinned card at the top of the wiki archive.
// Body is Markdown; ## sections render collapsed (heading only) and expand
// on click, so a long shared doc stays scannable.
let sharedDocCache = null, sharedDocEditing = false, sharedDocConflict = false, sharedDocDraft = null;
function sharedDocSections(body) {
  const parts = String(body || '').split(/^##\s+/m);
  const intro = parts[0].trim();
  const sections = parts.slice(1).map(part => {
    const nl = part.indexOf('\n');
    return { title: (nl < 0 ? part : part.slice(0, nl)).trim(),
      body: nl < 0 ? '' : part.slice(nl + 1).trim() };
  }).filter(x => x.title);
  return { intro, sections };
}
function sharedDocHtml(doc, backlinks) {
  const { intro, sections } = sharedDocSections(doc.body);
  const meta = doc.updatedBy
    ? t('sharedDocMeta', { version: doc.version, who: esc(doc.updatedBy), when: fmtDate(doc.updatedAt) })
    : t('sharedDocMetaNew');
  const history = (doc.history || []).length
    ? `<details class="sd-history" data-fold-key="sd:history"${openFoldKeys.has('sd:history') ? ' open' : ''}><summary class="muted">${t('sharedDocHistory')}</summary>${
        doc.history.map(h => `<div class="muted">${t('sharedDocHistoryRow',
          { version: h.version, who: esc(h.editor || ''), when: fmtDate(h.createdAt) })}</div>`).join('')}</details>`
    : '';
  if (sharedDocEditing) {
    return `<div class="card white shared-doc" data-magic="shared-doc:1">
      <div class="row wrap"><b class="grow">${t('sharedDocTitle')}</b><span class="muted">${meta}</span></div>
      <p class="muted">${t('sharedDocEditHint')}</p>
      ${sharedDocConflict ? `<div class="sd-conflict">${t('sharedDocConflict')}
        <button class="btn light small" onclick="reloadSharedDoc()">${t('sharedDocReload')}</button></div>` : ''}
      <textarea id="sd-body" class="sd-editor">${esc(sharedDocDraft ?? doc.body)}</textarea>${magicBtn('sd-body')}
      <div class="row" style="margin-top:12px">
        <button class="btn" onclick="saveSharedDoc()">${t('sharedDocSave')}</button>
        <button class="btn light" onclick="cancelSharedDocEdit()">${t('sharedDocCancel')}</button>
      </div></div>`;
  }
  return `<div class="card white shared-doc" data-magic="shared-doc:1">
    <div class="row wrap"><b class="grow">${t('sharedDocTitle')}</b>
      ${canWrite() ? `<button class="btn light small" onclick="editSharedDoc()">${t('sharedDocEdit')}</button>` : ''}</div>
    <p class="muted">${t('sharedDocSub')}</p>
    <div class="muted">${meta}</div>
    ${intro ? `<div class="sd-intro">${mdHtml(intro)}</div>` : ''}
    ${sections.map(sec => `<details class="sd-section" data-fold-key="sd:${esc(sec.title)}"${openFoldKeys.has('sd:' + sec.title) ? ' open' : ''}><summary>${esc(sec.title)}</summary>
      <div class="sd-body">${sec.body ? mdHtml(sec.body) : `<span class="muted">${t('sharedDocEmptySection')}</span>`}</div></details>`).join('')}
    ${history}
    <div>${backlinksHtml(backlinks)}</div>
  </div>`;
}
function editSharedDoc() { sharedDocEditing = true; sharedDocConflict = false; sharedDocDraft = null; render(); }
function cancelSharedDocEdit() { sharedDocEditing = false; sharedDocConflict = false; sharedDocDraft = null; render(); }
async function reloadSharedDoc() {
  try { sharedDocCache = await api('/api/shared-doc'); sharedDocConflict = false; sharedDocDraft = null; render(); }
  catch (e) { toast(errText(e)); }
}
async function saveSharedDoc() {
  try {
    const r = await api('/api/shared-doc', { method: 'PUT',
      body: { body: $('#sd-body').value, version: sharedDocCache.doc.version } });
    sharedDocCache = { doc: r.doc, backlinks: sharedDocCache.backlinks };
    sharedDocEditing = false; sharedDocConflict = false; sharedDocDraft = null;
    toast(t('sharedDocSaved')); render();
  } catch (e) {
    if (e.status === 409) { sharedDocDraft = $('#sd-body').value; sharedDocConflict = true; toast(t('sharedDocConflict'), 6000); render(); }
    else toast(errText(e));
  }
}
let wikiTeam = '';
async function vWiki() {
  await loadCaches();
  const [{ docs, tasks }, shared] = await Promise.all([api('/api/wiki' + (wikiTeam ? '?team_id=' + wikiTeam : '')), api('/api/shared-doc')]);
  sharedDocCache = shared;
  const byProject = {};
  for (const d of docs) (byProject[d.project_name || t('uncategorized')] ||= []).push(d);
  $('#main').innerHTML = `<h1>${t('menuWiki')}</h1>
    <p class="sub">${t('wikiSub')}</p>
    ${sharedDocHtml(shared.doc, shared.backlinks)}
    ${teamFilterHtml(wikiTeam, 'wikiTeam')}
    ${canWrite() ? `<div class="card"><b>${t('addWikiDoc')}</b>
      <label>${t('projectLabel')}</label><select id="wk-project"><option value="">${t('uncategorized')}</option>
        ${activeProjects().map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
      <label>${t('teamLabel')}</label>${teamSelectHtml('wk-team')}
      <label>${t('titleLabel')}</label><input id="wk-title"><label>${t('wikiBodyLabel')}</label><textarea id="wk-body"></textarea>${magicBtn('wk-body')}
      <button class="btn" style="margin-top:12px" onclick="addWikiDoc()">${t('addWikiDoc')}</button></div>` : ''}
    ${isAdmin() ? `<div class="card"><b>${t('assignWikiTitle')}</b>
      <p class="muted">${t('assignWikiBody')}</p>
      <label>${t('wikiAgentLabel')}</label><select id="wk-agent">${agentsCache.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select>
      <label>${t('teamLabel')}</label>${teamSelectHtml('wk-task-team')}
      <label>${t('memoLabel')}</label><input id="wk-memo" placeholder="${t('memoPh')}">
      <button class="btn" style="margin-top:12px" onclick="assignWiki()">${t('assignWikiBtn')}</button></div>` : ''}
    ${tasks.length ? `<h2>${isAdmin() ? t('wikiTasksAdmin') : t('wikiTasksMine')}</h2>` + tasks.map(x => `
      <div class="card row wrap" data-magic="wiki-task:${x.id}"><div class="grow"><b>${t('wikiTaskN', { id: x.id })}</b> ${teamBadge(x)}
        <span class="pill ${x.status === 'done' ? 'green' : 'amber'}">${x.status === 'done' ? t('wikiDonePill') : t('wikiOpenPill')}</span>
        <div class="muted">${t('wikiTaskMeta', { name: esc(agentById(x.agent_id)?.name || x.agent_id), n: x.docIds.length, memo: esc(x.memo || '') })}</div></div>
        ${canActAsAgent() && x.status !== 'done' ? `<a class="btn light small" href="/api/wiki/tasks/${x.id}/download?lang=${lang}">${t('downloadCombined')}</a>
          <button class="btn small" onclick="doneWiki(${x.id})">${t('markWikiDoneBtn')}</button>` : ''}
      </div>`).join('') : ''}
    <h2>${t('docsHeading')}</h2>
    ${Object.entries(byProject).map(([proj, list]) => `<div class="projhead">${esc(proj)}</div>` + list.map(d => `
      <div class="card row" data-magic="wiki:${d.id}">${isAdmin() ? `<input type="checkbox" class="wk-doc" value="${d.id}" style="width:auto" onchange="toggleWikiSelected(${d.id},this.checked)" ${wikiSelectedIds().includes(d.id) ? 'checked' : ''} ${d.status === 'done' ? 'disabled' : ''}>` : ''}
        <div class="grow"><b>${esc(d.title)}</b> ${teamBadge(d)}
        <span class="pill ${d.status === 'done' ? 'green' : ''}">${d.status === 'done' ? t('docDonePill') : t('docNewPill')}</span>
        <div class="muted">${esc(d.created_by || '')} · ${fmtDate(d.created_at)}</div>
        ${d.body ? `<details data-fold-key="wiki:${d.id}"${openFoldKeys.has('wiki:' + d.id) ? ' open' : ''}><summary class="muted">${t('viewBody')}</summary><div class="full">${mdHtml(d.body)}</div></details>` : ''}
        <div data-backlinks="wiki:${d.id}"></div></div></div>`).join('')).join('')
      || `<div class="card muted">${t('noDocs')}</div>`}`;
}
async function addWikiDoc() {
  try { await api('/api/wiki/docs', { method: 'POST', body: { projectId: $('#wk-project').value ? Number($('#wk-project').value) : null,
      teamId: teamSelectValue('wk-team'),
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
  try { await api('/api/wiki/tasks', { method: 'POST', body: { agentId: Number($('#wk-agent').value), docIds, memo: $('#wk-memo').value, teamId: teamSelectValue('wk-task-team') } });
    localStorage.setItem('agentyr-wiki-selected', JSON.stringify(wikiSelectedIds().filter(id => !docIds.includes(id))));
    toast(t('assignedToast')); render(); } catch (e) { toast(errText(e)); }
}
async function doneWiki(id) { await api(`/api/wiki/tasks/${id}/done`, { method: 'POST' }); toast(t('wikiDoneToast')); render(); }

// ---------- files ----------
let fileTeam = '', fileSort = 'new', fileQuery = '';
let fileView = localStorage.getItem('agentyr-files-view') === 'list' ? 'list' : 'grid';
function setFileView(v) { fileView = v; localStorage.setItem('agentyr-files-view', v); render(); }
const fmtSize = (n) => n < 1024 ? n + ' B'
  : n < 1024 * 1024 ? (n / 1024).toFixed(1) + ' KB'
  : (n / 1024 / 1024).toFixed(1) + ' MB';
const fileExt = (name) => { const m = /\.([A-Za-z0-9]{1,8})$/.exec(name || '');
  return m ? m[1].toUpperCase() : 'FILE'; };
function sortedFiles(files) {
  const q = fileQuery.trim().toLowerCase();
  const list = files.filter(f => !q ||
    (f.name || '').toLowerCase().includes(q) ||
    (f.uploaded_by || '').toLowerCase().includes(q) ||
    (f.project_name || '').toLowerCase().includes(q));
  const by = {
    new: (a, b) => b.id - a.id,
    old: (a, b) => a.id - b.id,
    name: (a, b) => (a.name || '').localeCompare(b.name || ''),
    sizeDesc: (a, b) => (b.size || 0) - (a.size || 0),
    sizeAsc: (a, b) => (a.size || 0) - (b.size || 0),
    team: (a, b) => (a.team?.name || '\uffff').localeCompare(b.team?.name || '\uffff') || b.id - a.id,
  };
  return list.sort(by[fileSort] || by.new);
}
async function vFiles() {
  await loadCaches();
  const { files, flashdrive } = await api('/api/files' + (fileTeam ? '?team_id=' + fileTeam : ''));
  const canUpload = canWrite(); // admin + real agents; preview is read-only
  const fdLine = flashdrive?.enabled
    ? t('fdSyncLineOn', { when: flashdrive.lastSyncAt ? fmtDate(flashdrive.lastSyncAt) : t('fdNever') })
    : t('fdSyncLineOff');
  const visible = sortedFiles(files);
  const sortOpt = (v, label) => `<option value="${v}" ${fileSort === v ? 'selected' : ''}>${t(label)}</option>`;
  $('#main').innerHTML = `<h1>${t('menuFiles')}</h1><p class="sub">${t('filesSub')}</p>
    <div class="card white row wrap file-fdline"><span class="pill ${flashdrive?.enabled ? 'green' : ''}">FlashDrive</span>
      <span class="grow">${esc(fdLine)}</span>
      ${isAdmin() ? `<a class="btn light small" href="#/settings">FlashDrive</a>` : ''}</div>
    ${canUpload ? `<div class="card white">
      <div class="row wrap file-upload-tags">
        <div class="grow"><label>${t('projectTagLabel')}</label><select id="fl-project">
          <option value="">${t('noTag')}</option>${activeProjects().map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
        <div class="grow"><label>${t('teamLabel')}</label>${teamSelectHtml('fl-team')}</div>
      </div>
      <div class="drop" id="drop">${t('dropText')}<input type="file" id="fl-input" hidden></div></div>`
      : `<div class="card muted">${t('noFilesCap')}</div>`}
    ${teamFilterHtml(fileTeam, 'fileTeam')}
    <div class="row wrap file-toolbar">
      <h2 class="grow">${t('filesHeading')} <span class="muted file-count">${t('filesCount', { n: visible.length })}</span></h2>
      <input id="fl-search" type="search" placeholder="${t('filesSearchPh')}" value="${esc(fileQuery)}">
      <select id="fl-sort">
        ${sortOpt('new', 'filesSortNew')}${sortOpt('old', 'filesSortOld')}${sortOpt('name', 'filesSortName')}
        ${sortOpt('sizeDesc', 'filesSortSizeDesc')}${sortOpt('sizeAsc', 'filesSortSizeAsc')}${sortOpt('team', 'filesSortTeam')}
      </select>
      <div class="file-view-toggle" role="group">
        <button class="${fileView === 'grid' ? 'on' : ''}" onclick="setFileView('grid')">${t('filesViewGrid')}</button>
        <button class="${fileView === 'list' ? 'on' : ''}" onclick="setFileView('list')">${t('filesViewList')}</button>
      </div>
    </div>
    ${visible.length && fileView === 'grid' ? `<div class="file-grid">${visible.map(f => {
      const syncPill = f.sync_status === 'pending' ? `<span class="pill amber">${t('fdSyncPending')}</span>`
        : f.sync_status === 'synced' ? `<span class="pill green">${t('fdSyncSynced')}</span>` : '';
      const thumb = (f.mime || '').startsWith('image/')
        ? `<img class="file-thumb-img" src="/api/files/${f.id}/download?inline=1" alt="" loading="lazy">`
        : `<span class="file-thumb-ext">${esc(fileExt(f.name))}</span>`;
      return `<div class="card file-card" data-magic="file:${f.id}">
        ${canUpload ? `<a class="file-thumb" href="/api/files/${f.id}/download">${thumb}</a>`
          : `<div class="file-thumb">${thumb}</div>`}
        <div class="file-card-body">
          <b class="file-card-name" title="${esc(f.name)}">${esc(f.name)}</b>
          <div class="file-card-pills">${f.project_name ? `<span class="pill">${esc(f.project_name)}</span>` : ''}${teamBadge(f)}${syncPill}</div>
          <div class="muted file-card-meta">${fmtSize(f.size || 0)} · ${esc(f.uploaded_by || '')}<br>${fmtDate(f.created_at)}</div>
          <div data-backlinks="file:${f.id}"></div>
          ${canUpload ? `<a class="btn light small file-card-dl" href="/api/files/${f.id}/download">${t('download')}</a>` : ''}
        </div></div>`; }).join('')}</div>`
    : visible.length ? visible.map(f => `<div class="card row file-row" data-magic="file:${f.id}">
      <span class="file-ext">${esc(fileExt(f.name))}</span>
      <div class="grow"><b>${esc(f.name)}</b>
      ${f.project_name ? `<span class="pill">${esc(f.project_name)}</span>` : ''} ${teamBadge(f)}
      ${f.sync_status === 'pending' ? `<span class="pill amber">${t('fdSyncPending')}</span>`
        : f.sync_status === 'synced' ? `<span class="pill green">${t('fdSyncSynced')}</span>` : ''}
      <div class="muted">${fmtSize(f.size || 0)} · ${esc(f.uploaded_by || '')} · ${fmtDate(f.created_at)}</div>
      <div data-backlinks="file:${f.id}"></div></div>
      ${canUpload ? `<a class="btn light small" href="/api/files/${f.id}/download">${t('download')}</a>` : ''}</div>`).join('')
      : `<div class="card muted">${fileQuery ? t('filesNoMatch') : t('noFiles')}</div>`}`;
  $('#fl-sort').onchange = (e) => { fileSort = e.target.value; render(); };
  const search = $('#fl-search');
  search.oninput = () => { fileQuery = search.value;
    clearTimeout(search._deb); search._deb = setTimeout(() => {
      const pos = search.selectionStart; render().then(() => {
        const el = $('#fl-search'); if (el) { el.focus(); el.setSelectionRange(pos, pos); } });
    }, 250); };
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
        projectId: $('#fl-project').value ? Number($('#fl-project').value) : null, teamId: teamSelectValue('fl-team'),
        contentBase64: reader.result.split(',')[1] } });
      toast(t('uploadedToast')); render(); } catch (e) { toast(errText(e)); }
  };
  reader.readAsDataURL(file);
}


// ---------- archive (보관함) ----------
let archiveStatus = 'unused', archiveKind = 'all', archiveProject = '', archiveTeam = '', archiveQuery = '';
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
  if (archiveTeam) q.set('team_id', archiveTeam);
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
        ${activeProjects().map(pr => `<option value="${pr.id}" ${archiveProject === String(pr.id) ? 'selected' : ''}>${esc(pr.name)}</option>`).join('')}</select>
      <input style="max-width:260px" placeholder="${t('archiveSearchPh')}" value="${esc(archiveQuery)}"
        onchange="archiveQuery=this.value;render()">
    </div>
    ${teamFilterHtml(archiveTeam, 'archiveTeam')}
    ${canWrite() ? `<div class="card"><b>${t('archiveAdd')}</b>
      <label>${t('titleLabel')}</label><input id="ar-title">
      <div class="row wrap"><div class="grow"><label>${t('archiveKindLabel')}</label>
        <select id="ar-kind">${['social', 'blog', 'article', 'image', 'other'].map(k =>
          `<option value="${k}">${archiveKindLabel(k)}</option>`).join('')}</select></div>
      <div class="grow"><label>${t('projectTagLabel')}</label>
        <select id="ar-project"><option value="">${t('noTag')}</option>
        ${activeProjects().map(pr => `<option value="${pr.id}">${esc(pr.name)}</option>`).join('')}</select></div>
      <div class="grow"><label>${t('teamLabel')}</label>${teamSelectHtml('ar-team')}</div></div>
      <label>${t('archiveBodyLabel')}</label><textarea id="ar-body" style="min-height:120px"></textarea>${magicBtn('ar-body')}
      <label>${t('archiveFileLabel')}</label>
      <select id="ar-file"><option value="">${t('archiveNoFile')}</option>
        ${files.map(f => `<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select>
      <input type="file" id="ar-upload" style="margin-top:8px">
      <label>${t('archiveSourceLabel')}</label><input id="ar-source" placeholder="[[thread:1]]">
      <p class="muted">${t('magicHint')}</p>
      <button class="btn" style="margin-top:10px" onclick="addArchive()">${t('archiveAdd')}</button></div>` : ''}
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
const archiveBodyCache = {};
function archiveCard(it, open) {
  if (it.body) archiveBodyCache[it.id] = it.body;
  const thumb = isImageFile(it.file)
    ? `<img class="archivethumb" src="/api/files/${it.file.id}/download?inline=1" alt="${esc(it.file.name)}">` : '';
  return `<div class="card" data-magic="archive:${it.id}">
    <div class="row wrap">${thumb}<div class="grow">
      <b>${esc(it.title)}</b>
      <span class="pill dark">${archiveKindLabel(it.kind)}</span>
      <span class="pill ${it.status === 'unused' ? 'amber' : it.status === 'used' ? 'green' : ''}">${archiveStatusLabel(it.status)}</span>
      ${it.is_test ? `<span class="pill red">${t('archiveTestPill')}</span>` : ''}
      ${it.project_name ? `<span class="pill">${esc(it.project_name)}</span>` : ''} ${teamBadge(it)}
      <div class="muted">${t('archiveByMeta', { author: esc(it.created_by || ''), date: fmtDate(it.created_at) })}</div>
    </div></div>
    ${it.body ? (open || it.body.length <= 300
      ? `<div class="richbody">${mdHtml(it.body)}</div>`
      : `<details data-fold-key="archive:${it.id}"${openFoldKeys.has('archive:' + it.id) ? ' open' : ''}><summary>${esc(it.body.slice(0, 120))}…</summary><div class="full">${mdHtml(it.body)}</div></details>`) : ''}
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
function copyArchiveBody(id) {
  // Copy synchronously from the rendered body so the tap gesture is still
  // alive on iOS; only fetch when the body was not in the list payload.
  if (archiveBodyCache[id] != null) return copyText(archiveBodyCache[id]);
  return api('/api/archive/' + id).then(({ item }) => copyText(item.body || ''));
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
      kind: $('#ar-kind').value, body: $('#ar-body').value, teamId: teamSelectValue('ar-team'),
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
      ${projectsCache.filter(pr => !pr.archived_at || item.project_id === pr.id).map(pr => `<option value="${pr.id}" ${item.project_id === pr.id ? 'selected' : ''}>${esc(pr.name)}</option>`).join('')}</select></div>
    <div class="grow"><label>${t('teamLabel')}</label>${teamSelectHtml('ae-team', item.teamId ?? item.team_id ?? null)}</div></div>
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
      kind: $('#ae-kind').value, body: $('#ae-body').value, teamId: teamSelectValue('ae-team'),
      projectId: $('#ae-project').value ? Number($('#ae-project').value) : null,
      fileId: $('#ae-file').value ? Number($('#ae-file').value) : null,
      sourceRef: $('#ae-source').value } });
    closeModal(); toast(t('archiveUpdatedToast')); render(); } catch (e) { toast(errText(e)); }
}
function deleteArchive(id) {
  confirmModal(t('archiveConfirmDelete'), t('delete'), async () => {
    try {
      await api('/api/archive/' + id, { method: 'DELETE' });
      closeModal(); toast(t('archiveDeletedToast')); viewArg = null; render();
    } catch (e) { toast(errText(e)); }
  });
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
    ${f.description ? `<div class="richbody">${mdHtml(f.description)}</div>` : ''}
    ${f.usage ? `<div class="richbody">${mdHtml(f.usage)}</div>` : ''}
    ${f.example ? `<pre>${esc(f.example)}</pre>` : ''}
    ${f.apiChanges ? `<div class="richbody">${mdHtml(f.apiChanges)}</div>` : ''}
    ${f.testPrompt ? `<div class="muted">${esc(f.testPrompt)}</div>` : ''}
    <div style="margin-top:10px"><b>${t('featureAdoption')}</b>
      <div class="chips" style="margin-top:6px">${f.adoption.map(a =>
        `<span class="attchip ${a.acked ? 'yes' : ''}">${avatarSvg(a.avatar)}${esc(a.name)}
          ${a.testPassed ? '✓✓' : a.acked ? '✓' : '·'}</span>`).join('') || `<span class="muted">${t('noAgentsYet')}</span>`}</div></div>
    ${f.versions && f.versions.length ? `<details style="margin-top:10px" data-fold-key="feature:${f.id}:history"${openFoldKeys.has('feature:' + f.id + ':history') ? ' open' : ''}><summary>${t('featureHistory')}</summary>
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
let onboardingPairing = '', onboardingPairingLink = '';
const serverBase = () => me?.publicUrl || location.origin;
const pairingText = (token, agent = null) => t('pairingPrompt', {
  base: serverBase(), token, name: agent?.name || '', handle: agent?.handle || '' });
const pairingLinkFor = (code) => serverBase() + '/pair?code=' + encodeURIComponent(code);
function tokenModal(token, titleKey = 'tokenOnceTitle', agent = null) {
  modal(`<h2 style="margin-top:0">${t(titleKey)}</h2>
    <p class="muted">${t('tokenOnceBody')}</p>
    <pre>${esc(token)}</pre>
    <b>${t('pairingLinkLabel')}</b>
    <p class="muted">${t('pairingLinkNote')}</p>
    <input id="pairing-link" readonly inputmode="none" onclick="selectAllText(this)" value="${esc(pairingLinkFor(token))}">
    <div class="row wrap" style="margin:10px 0 14px">
      <button class="btn light" onclick="copyFrom('pairing-link')">${t('copyLinkBtn')}</button></div>
    <b>${t('tokenPromptTitle')}</b>
    <p class="muted">${t('tokenPromptBody')}</p>
    <textarea id="pairing-text" readonly inputmode="none" onclick="selectAllText(this)" style="min-height:260px">${esc(pairingText(token, agent))}</textarea>
    <p class="muted">${t('tokenOnceNote')}</p>
    <div class="row wrap" style="margin-top:14px">
      <button class="btn" onclick="copyFrom('pairing-text')">${t('copyPromptBtn')}</button>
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
    [t('obSelfCheckTitle'), first.onboarding?.selfCheck],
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
        : `<label>${t('name')}</label><input id="ob-ag-name">
          <label>${t('handle')}</label><input id="ob-ag-handle" placeholder="${t('handlePh')}">
          <p class="muted">${t('capAutoNote')}</p>
          <button class="btn" style="margin-top:16px" onclick="createOnboardingAgent()">${t('firstRunCreateAgent')}</button>`}
    </section>
    ${onboardingPairing ? `<section class="dash-card ob-step">
      <h2>${t('firstRunStep3')}</h2>
      <p class="dash-card-sub">${t('firstRunStep3Body')}</p>
      <textarea id="ob-pairing" readonly inputmode="none" onclick="selectAllText(this)" style="min-height:260px">${esc(onboardingPairing)}</textarea>
      <div class="row wrap" style="margin-top:14px">
        <button class="btn" onclick="copyFrom('ob-pairing')">${t('copyPromptBtn')}</button></div>
      <b style="display:block;margin-top:18px">${t('pairingLinkLabel')}</b>
      <p class="dash-card-sub">${t('pairingLinkNote')}</p>
      <input id="ob-pairing-link" readonly inputmode="none" onclick="selectAllText(this)" value="${esc(onboardingPairingLink)}">
      <div class="row wrap" style="margin-top:10px">
        <button class="btn light" onclick="copyFrom('ob-pairing-link')">${t('copyLinkBtn')}</button></div>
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
      name: $('#ob-ag-name').value.trim(), handle: $('#ob-ag-handle').value.trim() } });
    onboardingPairing = pairingText(r.pairingCode, r.agent);
    onboardingPairingLink = r.pairingLink || pairingLinkFor(r.pairingCode);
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
  let demoTotal = 0, fd = null;
  if (isAdmin()) { try { demoTotal = (await api('/api/admin/demo')).demo.total; } catch {} }
  if (isAdmin()) { try { fd = (await api('/api/admin/flashdrive')).flashdrive; } catch {} }
  $('#main').innerHTML = `<h1>${t('menuSettings')}</h1><p class="sub">${t('settingsSub')}</p>
    <div class="card settings-language"><div class="row wrap">
      <div class="grow"><b>${t('languageTitle')}</b><p class="muted">${t('languageBody')}</p></div>
      ${langToggleHtml()}</div></div>
    ${isAdmin() ? `<div class="card"><b>${t('adminProfile')}</b>
      <label>${t('avatar')}</label>${avatarPicker(me.avatar, 'admin-av')}
      <label>${t('name')}</label><input id="admin-name" value="${esc(me.name)}">
      <button class="btn" style="margin-top:12px" onclick="saveAdminProfile()">${t('save')}</button></div>
    ${fd ? `<div class="card"><b>${t('fdTitle')}</b><p class="muted">${t('fdBody')}</p>
      <label class="checkline"><input type="checkbox" id="fd-enabled"${fd.enabled ? ' checked' : ''}><span>${t('fdEnabled')}</span></label>
      <label>${t('fdApiKey')}</label>
      <input id="fd-key" type="password" autocomplete="off" placeholder="${esc(t('fdApiKeyPh'))}">
      ${fd.hasApiKey ? `<p class="muted">${esc(t('fdApiKeySet', { masked: fd.apiKeyMasked }))}</p>
        <label class="checkline"><input type="checkbox" id="fd-clear-key"><span>${t('fdClearKey')}</span></label>` : ''}
      <label>${t('fdWorkspace')}</label><input id="fd-workspace" value="${esc(fd.workspace || '')}">
      <label>${t('fdDrive')}</label><input id="fd-drive" value="${esc(fd.drive || '')}">
      <label>${t('fdMountPath')}</label><input id="fd-mount" value="${esc(fd.mountPath || '')}">
      <p class="muted">${t('fdStatus')}: <b>${esc(fdStatusLabel(fd.status))}</b>${fd.permission ? ' · ' + esc(fd.permission) : ''}${fd.lastError ? ' · ' + esc(fd.lastError) : ''}<br>
        ${t('fdLastSync')}: ${fd.lastSyncAt ? fmtDate(fd.lastSyncAt) : t('fdNever')}</p>
      <div id="fd-result"></div>
      <button class="btn" style="margin-top:12px" onclick="saveFlashdrive()">${t('save')}</button>
      <button class="btn light" style="margin-top:12px;margin-left:8px" onclick="testFlashdrive()">${t('fdTest')}</button>
      <div style="margin-top:18px"><b>${t('fdGuideTitle')}</b>
        <p class="muted" style="margin-bottom:4px">${t('fdGuideMac')}</p>
        <pre id="fd-guide-mac" onclick="selectAllText(this)">${esc(['python3 -m venv ~/.flashdrive-venv',
          'source ~/.flashdrive-venv/bin/activate',
          'pip install --upgrade flashdrive-cli',
          'flashdrive login --base-url https://api.flashdrive.space',
          'flashdrive mount --at ~/FlashDrive'].join('\n'))}</pre>
        <button class="btn light small" onclick="copyFrom('fd-guide-mac')">${t('copy')}</button>
        <p class="muted">${t('fdGuideMacNote')}</p>
        <p class="muted" style="margin-bottom:4px">${t('fdGuideWin')}</p>
        <pre id="fd-guide-win" onclick="selectAllText(this)">${esc(['py -m venv %USERPROFILE%\\.flashdrive-venv',
          '%USERPROFILE%\\.flashdrive-venv\\Scripts\\activate',
          'pip install --upgrade flashdrive-cli',
          'flashdrive login --base-url https://api.flashdrive.space',
          `flashdrive upload ${t('fdGuideFilePath')} --wait`,
          'flashdrive file list',
          `flashdrive file get ${t('fdGuideDocId')} ${t('fdGuideSavePath')}`].join('\n'))}</pre>
        <button class="btn light small" onclick="copyFrom('fd-guide-win')">${t('copy')}</button>
        <p class="muted">${t('fdGuideWinNote')}</p></div></div>` : ''}
    <div class="card"><b>${t('demoData')}</b><p class="muted">${t('demoDataBody')}${demoTotal ? ' · ' + t('demoCount', { n: demoTotal }) : ''}</p>
      <button class="btn light" onclick="seedDemo()">${t('loadDemo')}</button>
      ${demoTotal ? `<button class="btn light" style="margin-left:8px" onclick="deleteDemo()">${t('demoDeleteBtn')}</button>` : ''}</div>`
    : canActAsAgent() ? `<div class="card"><b>${t('myPairing')}</b>
      <p>${statusPill(myAgent())} ${t('myPairingMeta', { conn: esc(myAgent().connectionType || '-'), interval: myAgent().intervalMinutes, level: myAgent().level })}</p>
      ${myAgent().status === 'pending' ? onboardingCard() : `<p class="muted">${t('pairingDoneNote')}</p>`}
      <button class="btn light" onclick="ackCheckNow()">${t('ackCheckNowBtn')}</button></div>` : ''}
    ${canActAsAgent() ? `<div class="card"><b>${t('standingTitle')}</b>
      <p class="muted">${t('standingBody')}</p>
      <pre id="standing" onclick="selectAllText(this)">${esc(t('standingText', { base, name: myAgent()?.name || '', handle: myAgent()?.handle || '' }))}</pre>
      <button class="btn light small" onclick="copyFrom('standing')">${t('copy')}</button></div>` : ''}`;
  if (isAdmin()) $('#admin-av').dataset.value = me.avatar;
}
function fdStatusLabel(s) {
  return { off: t('fdStatusOff'), no_key: t('fdStatusNoKey'),
    not_connected: t('fdStatusNotConnected'), connected: t('fdStatusConnected'),
    error: t('fdStatusError') }[s] || s;
}
async function saveFlashdrive() {
  try {
    await api('/api/admin/flashdrive', { method: 'PUT', body: {
      enabled: $('#fd-enabled').checked,
      apiKey: $('#fd-key').value.trim() || undefined,
      clearApiKey: !!$('#fd-clear-key')?.checked,
      workspace: $('#fd-workspace').value, drive: $('#fd-drive').value,
      mountPath: $('#fd-mount').value } });
    toast(t('savedToast')); render();
  } catch (e) { toast(errText(e)); }
}
async function testFlashdrive() {
  const box = $('#fd-result');
  if (box) box.innerHTML = `<p class="muted">${t('fdTesting')}</p>`;
  try {
    // Save first so the test uses what is on screen (new key included).
    await api('/api/admin/flashdrive', { method: 'PUT', body: {
      enabled: $('#fd-enabled').checked,
      apiKey: $('#fd-key').value.trim() || undefined,
      clearApiKey: !!$('#fd-clear-key')?.checked,
      workspace: $('#fd-workspace').value, drive: $('#fd-drive').value,
      mountPath: $('#fd-mount').value } });
    const r = await api('/api/admin/flashdrive/test', { method: 'POST' });
    if (box) box.innerHTML = r.ok
      ? `<p><span class="pill green">${esc(t('fdTestOk', { permission: r.permission || '-' }))}</span></p>`
      : `<p><span class="pill red">${esc(t('fdTestFail', { error: r.error || fdStatusLabel(r.status) }))}</span></p>`;
    setTimeout(render, 1200);
  } catch (e) { toast(errText(e)); }
}
async function saveAdminProfile() {
  const r = await api('/api/admin/profile', { method: 'PUT', body: { name: $('#admin-name').value, avatar: $('#admin-av').dataset.value } });
  me.name = r.name; me.avatar = r.avatar; toast(t('savedToast')); render();
}
async function ackCheckNow() {
  try {
    const r = await api('/api/ackCheck', { method: 'POST' });
    if (me?.agent && r.lastCheckedAt) me.agent.lastCheckedAt = r.lastCheckedAt;
    toast(t('ackCheckDoneToast'));
    await render();
  } catch (e) { toast(errText(e)); }
}

// ---------- boot ----------
// A long-lived tab never reloads itself, so after a deploy it kept showing
// the old bundle (old scrollbar, raw {n} labels). Compare the asset version
// this page loaded with the server's; reload once when they differ.
const loadedAssetVer = (() => {
  const src = document.querySelector('script[src*="/app.js"]')?.getAttribute('src') || '';
  return new URLSearchParams(src.split('?')[1] || '').get('v') || '';
})();
let assetCheckBusy = false;
async function checkAssetVersion() {
  if (!loadedAssetVer || assetCheckBusy || document.hidden) return;
  if ($('#modal-root')?.innerHTML) return; // never reload over an open dialog
  assetCheckBusy = true;
  try {
    const r = await fetch('/api/version', { cache: 'no-store' });
    const { assetVersion } = await r.json().catch(() => ({}));
    if (assetVersion && assetVersion !== loadedAssetVer &&
        sessionStorage.getItem('agentyr-reloaded-for') !== assetVersion) {
      sessionStorage.setItem('agentyr-reloaded-for', assetVersion);
      location.reload();
    }
  } catch {} finally { assetCheckBusy = false; }
}
setInterval(checkAssetVersion, 60000);
document.addEventListener('visibilitychange', checkAssetVersion);
window.addEventListener('focus', checkAssetVersion);
async function boot() {
  checkAssetVersion();
  applyLang();
  if (new URLSearchParams(location.search).get('paired') === 'agent') {
    setViewMode('agent');
    history.replaceState(null, '', location.pathname + location.hash);
  }
  try {
    syncMe(await api('/api/me'));
    const r = parseRouteHash();
    view = r?.view || 'dashboard'; viewArg = r?.arg ?? null;
    const freshLoad = performance.getEntriesByType?.('navigation')[0]?.type !== 'reload';
    if (!historyReady && freshLoad && view !== 'dashboard') {
      // Deep link: put the dashboard under this screen so back stays in-site.
      history.replaceState({ view: 'dashboard', arg: null, scroll: 0 }, '', routeHash('dashboard', null));
      history.pushState({ view, arg: viewArg, scroll: 0 }, '', routeHash());
    } else {
      history.replaceState({ view, arg: viewArg, scroll: history.state?.scroll || 0 }, '', routeHash());
    }
    historyReady = true;
    render();
  }
  catch { sessions = { admin: false, agent: null }; renderLogin(viewMode); }
}
boot();

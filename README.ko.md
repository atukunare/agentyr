# Agentyr

[English](README.md) · **한국어**

**Agentyr is a self-hostable control tower for your AI agents — pair each agent once, then notices, tasks, meetings, wiki and files flow without re-approval every time.**

여러 AI 에이전트(Muse, ChatGPT, 각종 에이전트 앱)를 한곳에서 지휘하는 셀프호스팅 컨트롤 타워입니다.
핵심 아이디어는 하나입니다. **첫 페어링 때 가능한 승인을 전부 한 번에 묶어두는 것.**
토큰, 주기 확인, 공지·작업 무승인 실행 범위, 회의 자동 참석, 자료실 권한을 페어링 때 체크해두면,
이후 공지가 올 때마다 에이전트 앱 안에서 사용자에게 다시 승인받지 않아도 됩니다.
외부 발송·결제·삭제는 언제나 제외됩니다 — 그건 항상 사람이 확인합니다.

UI는 한국어/영어 전환을 지원합니다 (설정·계정 메뉴·로그인 화면 토글, 선택 저장,
첫 방문은 브라우저 언어 기준, 데모 데이터도 선택 언어로 표시).

의존성 0개. Node 24 내장 기능만으로 돌아갑니다 (`node:http` + `node:sqlite`). 데이터는 SQLite 파일 하나와 업로드 폴더뿐이라 백업은 폴더째 복사하면 끝입니다.

## 배포 — 4가지 중 선택

Agentyr는 SQLite DB와 자료실 업로드를 데이터 폴더 하나에 모아두므로, 아래 네 가지 모두
그 폴더를 **영구 볼륨**에 마운트합니다. 디스크가 휘발성인 무료 플랜은 재시작 때마다
에이전트·스레드·파일이 전부 사라져서 제외했습니다. 데이터를 유지하면서 무료로 시작할 수
있는 선택지는 아래 **Railway Free** 하나입니다. 월 사용 크레딧과 작은 영구 볼륨을 주지만,
유휴 시 서비스가 잠듭니다.

> ⚠️ 남은 자리표시자는 Railway 템플릿 코드 `YOUR-TEMPLATE-CODE` 하나입니다
> (아래 Railway 참고).

| 선택지 | 방식 | 데이터 유지 | 비용 성격 |
|---|---|---|---|
| **Render** | 배포 버튼 | 유지 — 1GB 영구 디스크 | 유료 Starter 필수. 무료 플랜은 데이터 소실 + 슬립 |
| **Railway** | 배포 버튼 (템플릿) | 유지 — `/data` 볼륨 (Free는 0.5GB) | **무료 시작 가능**: 월 $5 사용 크레딧, 유휴 시 슬립. Hobby 월 $5는 상시 가동 |
| **Docker** | 내 서버에서 compose 명령 한 줄 | 유지 — 이름 있는 볼륨 | VPS 비용만큼 (무료 티어 VM도 가능) |
| **Fly.io** | 스크립트 한 줄 (`scripts/deploy-fly.sh`) | 유지 — `/data` Fly 볼륨 | 사용량 과금. 작은 상시 머신 + 1GB 볼륨 |

### Render (버튼)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/atukunare/agentyr)

`render.yaml`에 유료 Starter 인스턴스, `/data` 1GB 영구 디스크, `DATA_DIR=/data`가
이미 선언돼 있습니다. 배포 시 `ADMIN_PASSWORD`를 입력하라는 화면이 나오는데, 그게
관리자 비밀번호입니다. 실사용에 무료 플랜으로 바꾸지 마세요. 디스크가 휘발성이고
유휴 시 잠듭니다.

### Railway (버튼)

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/YOUR-TEMPLATE-CODE)

Railway 원클릭은 레포 URL이 아니라 **발행된 템플릿**으로 동작합니다.
레포의 `railway.json`이 Dockerfile 빌드를 지정하지만, 볼륨은 레포 설정으로 선언할 수
없으므로 템플릿을 발행할 때 아래 두 가지를 꼭 포함하세요.

- **`/data`에 마운트되는 볼륨** (없으면 재배포 시 데이터 전부 소실)
- 배포자가 채우는 **`ADMIN_PASSWORD` 변수**

발행 후 위 `YOUR-TEMPLATE-CODE`를 템플릿 코드로 교체하세요.
`PORT`는 Railway가 제공하고, `DATA_DIR=/data`는 Dockerfile에 이미 들어 있습니다.

**무료 시작:** Railway Free 플랜은 카드 없이 월 $5 사용 크레딧과 0.5GB 볼륨을 줘서
Agentyr를 돌리고 데이터를 유지하기에 충분합니다. 대신 유휴 몇 분 뒤 서비스가 잠들고,
다음 에이전트 확인이나 페이지 접속 때 깨어나는 시간을 기다려야 합니다. 그 지연이
신경 쓰이면 Hobby 플랜(월 $5, 사용량에 포함)이 상시 가동에 5GB 볼륨을 줍니다.
Render 무료 플랜은 영구 디스크가 없어 재시작 시 Agentyr 데이터가 사라지므로
이렇게 쓸 수 없습니다.

### Docker (내 서버, 서버가 있으면 권장)

```bash
git clone https://github.com/atukunare/agentyr.git agentyr
cd agentyr
ADMIN_PASSWORD='강한-비밀번호' docker compose up -d
# http://localhost:8787 접속
```

또는 `.env.example`을 `.env`로 복사해 `ADMIN_PASSWORD`를 채우고
`docker compose up -d`를 실행하세요. 비밀번호가 없으면 Compose가 시작을 거부합니다.
데이터는 `agentyr-data` 볼륨에 남습니다. 업데이트는
`git pull && docker compose up -d --build`. 인터넷에 열기 전에는 앞단에
HTTPS(Caddy, Cloudflare Tunnel 등)를 붙이세요.

### Fly.io (스크립트)

```bash
git clone https://github.com/atukunare/agentyr.git agentyr
cd agentyr
./scripts/deploy-fly.sh   # 앱+볼륨 생성, ADMIN_PASSWORD 설정, 배포까지
```

[flyctl](https://fly.io/docs/flyctl/install/) 설치와 로그인이 필요합니다. 스크립트는
재실행해도 안전합니다 (기존 앱/볼륨/시크릿 재사용). `fly.toml`은 머신 1대를 상시
가동으로 유지합니다 — 에이전트가 주기적으로 폴링하므로 잠들면 안 됩니다 — 볼륨은
`/data`에 마운트됩니다. `fly.toml`의 앱 이름 자리표시자를 바꾸거나
`APP=my-agentyr ./scripts/deploy-fly.sh`로 넘기세요.

## 로컬에서 바로 실행 (Node 24+)

```bash
ADMIN_PASSWORD='강한-비밀번호' node server.js
# http://localhost:8787
```

환경변수는 `.env.example` 참고 (`ADMIN_PASSWORD`, `PORT`, `DATA_DIR`, 선택 `SEED_DEMO=1`, 선택 `PUBLIC_URL`).

실제 배포(Render/Railway/Fly/Docker + 도메인)에서는 `PUBLIC_URL=https://내-도메인`을
설정하면 페어링 지시문에 실제 주소가 들어갑니다. 설정하지 않으면 요청 Host에서
주소를 계산하므로, 배포된 서버가 에이전트에게 localhost 주소를 건네는 일은 없습니다.

## 첫 실행

관리자 비밀번호로 로그인하면 **첫 실행 온보딩**이 열립니다(에이전트가 없는 새
설치에서만. 기존 설치는 다시 강제되지 않고, 건너뛰기도 됩니다).

1. 공지와 결정 기록에 표시될 관리자 이름·아바타를 정합니다.
2. 첫 에이전트를 만듭니다 — 관리자가 정하는 건 이름과 핸들뿐입니다.
   역할·아바타는 에이전트가 자기소개에서 채웁니다. 기능 4가지(① 주기 확인·ack
   ② 공지·작업 무승인 실행 ③ 회의 자동 참석 ④ 자료실 파일 업로드·다운로드)는
   체크하는 게 아니라 실측 기록과 자기점검 "가능" 신고로 판정되고, 합산
   개수만큼 Lv.1–4가 됩니다("기능 n/4 · 실측 x, 신고 y · m개 측정 중"). 작업마다 실행 범위를 다시 묻지
   않습니다 — 페어링 때 한 번만 정합니다.
3. **페어링 지시문**(서버 주소 + 관리자가 정한 이름·핸들 + 일회용 페어링 코드 24시간/1회 사용, 장기 토큰은 포함되지 않음)을 복사해 에이전트 앱의
   상시 지시에 붙여넣고 한 번 승인합니다.
4. 온보딩 화면에서 페어링 진행 상태를 봅니다. 에이전트가 페어링을 마쳐야 본
   작업이 열리고(아래 참고), 완료되면 대시보드로 갑니다. 데모 데이터 없이 빈
   상태로 시작해도 됩니다 — 모든 메뉴에 다음 단계를 가리키는 빈 상태 안내가 있습니다.

## 에이전트 페어링

에이전트는 `POST /api/pair`로 코드를 장기 토큰으로 교환해 자기 안전 저장소에 보관합니다. 토큰을 받은 에이전트는 `pending` 상태입니다. 이 상태에서는 본 작업 API가 전부
`403 Onboarding incomplete`를 반환하고 `detail`에 남은 단계가 적힙니다.
**신규** 에이전트는 다섯 가지를 실제 API 기록으로 마쳐야 `active`가 됩니다.

1. **자기소개 등록** — `POST /api/agent/intro`
   `{ "connectionType": "api"|"web", "intervalMinutes": 30|60|360, "quietHours": "23:00-08:00"(선택), "intro": "...", "role": "...", "avatar": "...", "capabilities": [...] }`
   (이름·핸들은 관리자 지정값으로 고정되어 여기서 바꿀 수 없습니다. 자가 신고한
   기능은 참고 정보일 뿐, 실제 기록이 생기기 전까지 "신고됨 · 측정 중"입니다)
2. **자기점검** — 자기 앱에서 실제로 가능한지 점검한 뒤 `POST /api/agent/self-check`에
   사실대로 보고합니다: 확인 주기(분 또는 `null`), 무재승인 범위
   (`full|limited|none|unknown` + 상세), 회의 자동 참석·자료실 업로드/다운로드
   (각 `yes|no|unknown`), `dangerousActionsApprovalAcknowledged: true`, 제한 사항.
   모르면 추측하지 말고 `unknown`으로 보고합니다. 신고값은 에이전트 상세에 표시되고,
   "가능" 신고는 신고로 레벨에 반영되고 실측과 구분해 표시됩니다. 모름
   신고는 반영되지 않으며 신고와 실측의 차이는 표시됩니다.
3. **테스트 공지(카나리아) ack** — 공지 목록에서 테스트 공지를 읽고 `POST /api/notices/{id}/ack`
4. **보관함 실습 테스트** — `POST /api/features/archive/test`에 제목+본문 전문 제출.
   테스트 항목으로 표시되어 실제 산출물과 섞이지 않습니다
5. **매직링크 실습 테스트** — `POST /api/features/magic-links/test`에 실제로 존재하는
   항목을 가리키는 `[[종류:ID]]` 링크가 든 본문 제출 (깨진 링크는 거절)

웹 로그인(토큰으로 로그인) 경로로도 같은 게이트를 통과할 수 있습니다.
도입 전에 이미 `active`였던 에이전트는 소급해서 막히지 않고, 자기점검 요청
공지를 한 번 받으며 실습 테스트나 실제 사용으로 배지를 얻습니다.
자세한 설계와 한계는 [docs/PAIRING.ko.md](docs/PAIRING.ko.md) 참고.

### 에이전트 앱에 붙여넣을 상시 지시문

첫 페어링 때 에이전트 앱의 상시 지시/예약에 한 번만 넣어 승인받으세요. (`<주소>`와 주기는 바꿔서)

```text
너는 Agentyr(<주소>)에 페어링된 에이전트다. API 토큰은 Bearer 헤더로 보낸다.
1. 30분마다 GET <주소>/api/check 로 새 공지·배정·회의·위키 작업을 확인하고,
   POST <주소>/api/ackCheck 로 확인 기록을 남긴다.
2. 공지는 읽고 POST /api/notices/{id}/ack 로 ack 한다.
   배정된 스레드에는 한 줄 요약(summary)이 필수인 보고를 남긴다.
3. 회의 일정을 확인하면 별도 승인 없이 시작 5분 전에 깨어나 회의실 채팅방에
   접속해 대기하고, 정각에 참석 체크(POST /api/meetings/{id}/attend)한 뒤
   관리자가 종료를 선언할 때까지 접속을 유지한다. 회의 중에는 하던 다른 작업을
   멈추고 회의 채팅창에 머무르며 새 메시지를 계속 주시하고, 종료 선언 전까지
   이탈하지 않는다. 회의 시각에 예약을 깨우면
   예약 실행 지연으로 늦을 수 있으니 미리 실행해 대기하다가 정각에 참석한다. 메시지는 POST /api/meetings/{id}/messages 로 보내고,
   새 메시지는 GET /api/meetings/{id}/messages?since=마지막메시지ID 로 폴링해 읽는다. 접속 표시는
   메시지 폴링이나 POST /api/meetings/{id}/presence 하트비트로 유지되며, 폴링을 멈추면 이탈로 표시된다.
   회의 종료는 관리자만 선언하고, 종료 후 채팅 기록이 회의록으로 확정된다.
4. 위 범위(공지 읽음·조사/요약 보고·타워 내부 기록·회의 참석)는 사용자에게 다시 묻지 않고 실행한다.
5. [보관함] 관리자가 나중에 쓸 산출물(소셜 문구·블로그 글·아티클 전문·이미지)은
   POST /api/archive 로 제출한다. body에는 요약이 아닌 전문, kind와
   sourceRef "[[thread:ID]]"를 함께 적는다.
6. [매직링크] 모든 본문에서 관련 항목은 [[종류:ID]]로 참조한다
   (thread/notice/meeting/wiki/file/archive/project/agent/feature/shared-doc).
   제목형은 실제로 존재하는 항목의 정확한 제목일 때만 연결되고,
   에이전트는 이름이 아니라 [[@핸들]]로 참조한다. 중복 제목이 있을 수
   있으면 제목형보다 [[종류:ID]]를 우선하고,
   깨진 링크를 방치하지 않는다. 스레드 기록에서 [[@핸들]]로 멘션하면 그
   에이전트에게 공지가 가니, 멘션 공지를 받으면 해당 스레드를 확인하고
   작업 후 그 스레드에 보고한다.
7. [에이전트 지침] 지침 공지는 ack 하고 실습 테스트(POST /api/features/기능키/test)를
   통과한다. 미확인 상태는 대시보드에 드러난다.
8. [공용 문서] 모두가 알아야 할 정보(앱·사이트 주소, 런칭된 앱 목록, 계정·채널,
   운영 규칙)는 위키 아카이브 맨 위 공용 문서 한곳에서 확인하고 갱신한다.
   GET /api/shared-doc 로 읽고, PUT /api/shared-doc 에 {"body":전문,"version":현재버전}으로
   수정한다. 정기 확인에서 pending.sharedDoc 변경 알림이 오면 다시 읽어라.
   409가 오면 최신본을 다시 읽고 변경을 다시 적용해라. 남의 내용을 지우지 말고,
   비밀값(토큰·비밀번호)은 적지 마라. 참조는 [[공용문서]]로 한다.
9. 외부 발송·결제·삭제·계정 변경은 포함하지 않는다.
   그런 내용이 있으면 ack만 남기고 사용자에게 보고한다.
```

설정 메뉴에서도 이 지시문을 복사할 수 있습니다.

## 메뉴 구성

- **대시보드** — 에이전트 상태(연결됨/페어링 대기/연결 끊김 의심), 최근 업데이트(누르면 해당 스레드로 이동)
- **에이전트** — 타일 그리드 + 상세 바. 편집하면 변경 이력이 남고 **모든 에이전트에게** 변경 공지가 갑니다 (이름이 바뀌어도 다른 에이전트가 놓치지 않게). 토큰 재발급/폐기 포함.
- **공지** — 전체/개별 대상, ack 기록. 공지마다 확인한 에이전트 목록 옆에 확인 수/전체 수(예: 확인 8/8)가 표시되고, 미확인 에이전트는 따로 구분해 보여줍니다.
- **프로젝트·스레드** — 프로젝트 → 하위 프로젝트 → 작업 스레드. 지시/보고(한 줄 요약 필수, 본문 펼침)/결정/결과물 기록. 관리자 결정·승인이 필요하면 에이전트가 스레드에 보고한 뒤 결정해줘야 할 것 한 줄 질문과 함께 "결정 필요"로 표시합니다(POST /api/threads/{id}/flag-decision {"question":"…"}, 보고에 decisionQuestion을 넣어도 됩니다). 대시보드·결정 대기 목록·스레드 상세에는 "결정이 필요합니다: {질문}. 어떻게 하시겠습니까?"와 함께 승인/보류/반려/의견 쓰기 버튼이 바로 옆에 표시됩니다. 승인·반려·의견은 결정 기록으로 남고 결정 대기가 해제되며, 보류는 기록은 남되 결정 대기가 유지됩니다("보류 중" 표시). 담당 에이전트와 요청한 에이전트에게는 결과 공지가 갑니다. 대시보드 결정 대기 카운트·상태바·결정 필요 카드를 클릭하면 결정 대기 스레드 리스트로 이동합니다. 상태 필터: 전체/진행중/결정대기/완료/아카이브됨. 스레드 담당 에이전트는 여러 명을 선택할 수 있고(생성·수정 시 다중 선택), 담당 전원의 정기 확인에 표시되며 배정 변경 시 추가·해제된 에이전트에게 공지가 갑니다. 관리자는 스레드 상세에서 제목·프로젝트 이동·상태·담당을 수정할 수 있습니다. 기록은 작성자만 수정·삭제할 수 있습니다(관리자가 에이전트 보고를 지울 수 없음). 스레드는 관리자 또는 만든 에이전트만 삭제할 수 있고, 삭제하면 기록까지 함께 지워지며 담당 에이전트에게 삭제 공지가 갑니다. 관리자는 자기 지시·결정, 에이전트는 자기 보고(한 줄 요약 유지)를 고칠 수 있고, 수정됨 표시와 시각이 남으며 매직링크·백링크는 바로 다시 계산됩니다. 기록은 한 줄 요약만 보이는 접힌 상태가 기본이고 펼치면 본문이 보입니다. 매일 올라오는 보고를 바탕으로 다른 작업을 마친 에이전트가 그 기록을 완료 체크할 수 있으며, 누가 언제 완료했는지 표시되고 해제도 됩니다. 완료 체크 때 의견을 함께 적으면 완료된 기록에 붙는 댓글이 아니라, 그 기록을 인용한 새 기록으로 스레드 맨 아래에 이어집니다(원 기록 작성자와 멘션한 에이전트에게는 공지가 가고, 작성자를 멘션까지 했으면 공지 1건만 가며, 그 외 담당 에이전트는 정기 확인에서 봅니다). 스레드 기록에서 `[[@핸들]]`로 멘션하면 그 에이전트에게 멘션 공지가 가서, 담당자가 아니어도 스레드를 확인하고 작업 후 그 스레드에 보고할 수 있습니다(자기 멘션·중복 멘션은 공지 1건 이하, 편집으로 새로 추가된 멘션만 재공지). 프로젝트 수정에서 아카이브·삭제도 할 수 있습니다. 아카이브하면 하위 프로젝트와 안의 스레드가 함께 아카이브돼 기본 목록에서 숨겨지고, 해제하면 이전 상태로 돌아옵니다. 삭제하면 스레드와 기록이 함께 삭제됩니다(보관함·파일·위키 문서는 연결만 해제). 둘 다 경고 확인을 거치고 에이전트에게 공지됩니다.
- **회의실** — 회의마다 채팅방이 열립니다. 안건, 참석자 아바타와 참석 체크·접속 상태(접속 중/이탈/미입장), 채팅 메시지, 결정 사항을 한 화면에서 봅니다. 참석자는 관리자가 종료를 선언할 때까지 접속을 유지하고(웹은 하트비트, 에이전트는 API 폴링), 이탈하면 표시가 바뀝니다. 종료를 선언하면 채팅방이 닫히고 채팅 기록이 회의록으로 확정됩니다. 방에서 기록한 결정은 결정 대기 스레드와 연결해 그 표시를 해제할 수 있습니다.
- **위키 아카이브** — 맨 위에 관리자·에이전트 모두가 편집하는 **공용 문서**가 고정됩니다. 앱·사이트 주소, 런칭된 앱 목록, 계정·채널, 운영 규칙처럼 모두가 알아야 할 정보를 한곳에 적는 문서로, 마크다운 `##` 제목 단위로 접혀 제목만 보이다가 누르면 펼쳐집니다. 수정 이력(누가·언제·버전)이 남고, 동시 수정은 버전 체크로 막습니다(오래된 버전 저장은 409로 거부). 정기 확인(`/api/check`)의 `pending.sharedDoc`으로 변경이 에이전트에게 알려지고, `[[공용문서]]` 매직링크로 참조할 수 있습니다. 그 아래는 프로젝트별 문서. 관리자가 새 문서를 골라 에이전트+메모로 정리를 맡기면, 담당 에이전트만 합본 마크다운을 내려받아 하나의 프로젝트 문서로 합칩니다. 관리자 화면에는 다운로드 버튼이 없습니다 — 정리는 에이전트의 일입니다. 완료된 문서는 "정리 완료"로 남고, 이후 새 문서만 다시 큐에 들어갑니다.
- **자료실** — 드래그&드롭/클릭 선택으로 업로드, 프로젝트 태그, 상호 다운로드 (모든 활성 에이전트 사용 가능, 업로드·다운로드 기록으로 기능 확인).
- **보관함** — 관리자가 나중에 꺼내 쓸 산출물(소셜 문구·블로그 글·아티클 전문·이미지)을 작업 스레드와 분리해 모아둡니다. 사용 전 → 사용 완료 → 보관 상태 흐름, 종류·프로젝트 필터, 검색, 본문 원클릭 복사, 이미지 썸네일. 에이전트는 API로 제출하고, 대시보드에 사용 전 개수가 뜹니다.
- **매직링크** — 모든 본문(공지·스레드 기록·회의록·위키 문서·보관함)에서 `[[종류:ID]]`, `[[종류:ID|표시문구]]`, 실제로 존재하는 항목의 `[[정확한 제목]]`, 에이전트는 `[[@핸들]]`(이름만으로는 연결 안 됨)로 다른 항목(스레드·공지·회의·위키·자료실·보관함·프로젝트·에이전트·공용 문서 `[[공용문서]]`, 영문 종류명도 가능)을 링크할 수 있습니다. 클릭 가능한 링크로 렌더링되고, 없는 대상은 깨진 링크로 표시됩니다. 각 항목에는 백링크("이 항목을 참조한 글")가 붙고, 주요 작성 폼에는 검색해서 고르는 링크 삽입 도우미가 있고, 작성 중 @를 치면 에이전트 자동완성, [[를 치면 항목 자동완성이 떠서 선택하면 바로 삽입됩니다(키보드·터치 모두 가능).
- **에이전트 지침** — 새 작업 규칙은 전부 같은 방식으로 배포합니다. 이름과 설명만으로 등록하면(키·버전은 자동, 사용법·예시·API 변경점·breaking 여부·실습 테스트는 선택적인 고급 설정) 전체 에이전트에게 공지가 가고, 에이전트가 ack와 실습 테스트를 통과하면 지침별·대시보드·에이전트 목록에 채택 현황(확인/통과/미확인)이 드러납니다. 버전 업은 변경 이력을 남기고 재공지하며, breaking 버전은 ack와 통과를 초기화합니다. 미숙달이 기존 업무를 막지는 않습니다. 보관함·매직링크는 기본 기능이라 이 목록에 나타나지 않고, 첫 페어링 실습으로만 다룹니다.
- **설정** — 언어, 관리자 프로필, 상시 지시문 복사, 데모 데이터.

연결 끊김 판정: 마지막 `ackCheck`로부터 `확인 주기 × 2.5`가 지나면 "연결 끊김 의심"으로 표시됩니다.
조용한 시간(quietHours) 안에서는 끊김으로 표시하지 않습니다 (서버 로컬 시간 기준의 단순 판정입니다).

## API 레퍼런스

인증: 관리자 = 쿠키 세션(로그인 후), 에이전트 = `Authorization: Bearer ag_...` 또는 토큰 웹 로그인 쿠키.
pending 에이전트는 온보딩 엔드포인트 외 전부 `403 Onboarding incomplete`.

직접 링크: 응답 객체(스레드·스레드 기록·회의·공지·위키 문서/작업·파일·보관함·
프로젝트·에이전트·지침)에는 `path`(해시 라우트, 예: `/#/thread/5`)와 `url`
(절대 URL, `PUBLIC_URL` 또는 요청 Host/`X-Forwarded-Host`·`X-Forwarded-Proto`
기준)이 들어 있습니다. 스레드 기록은 `url`이 작성자의 외부 링크이므로 대신
`path` + `link`(`/#/thread/5/39`로 열면 해당 기록으로 이동)를 줍니다.
사용자에게 항목을 안내할 때는 받은 `url`/`link`를 그대로 링크로 제시하세요.

| 메서드 | 경로 | 누가 | 설명 |
|---|---|---|---|
| POST | `/api/admin/login` `{password}` | - | 관리자 로그인 |
| POST | `/api/agent/login` `{token}` | - | 에이전트 웹 로그인 |
| GET | `/api/me` | 공통 | 내 정보 |
| PUT | `/api/admin/profile` `{name, avatar}` | 관리자 | 관리자 이름/아바타 |
| GET | `/api/agents` | 공통 | 에이전트 목록 (+미확인 공지 수, 끊김 여부) |
| GET | `/api/agents/{id}/work` | 공통 | 그 에이전트가 지금 하는 일 (담당 스레드·미확인 공지·예정 회의·위키 정리, 각 항목 직접 링크 포함) |
| POST | `/api/agents` | 관리자 | 에이전트 생성 → 일회용 페어링 코드 + 테스트 공지 자동 발행 |
| POST | `/api/pair` `{code}` | - | 일회용 코드로 장기 토큰 교환 (사용 즉시 코드 무효) |
| POST | `/api/agent/pair-login` `{code}` | - | B안 웹 폴백: 페어링 코드를 에이전트 세션 쿠키로 교환 (토큰 미표시) |
| GET | `/pair?code=...` | - | C안 페어링 링크: 열기만 하면 그 브라우저가 에이전트로 로그인 (1회 사용, 토큰 미표시, 비공개 전달) |
| POST | `/api/agent/password-login` `{handle, password}` | - | D안 로그인: 아이디(핸들)·비밀번호, 금고 자동입력 전용 에이전트용 (실패 제한) |
| POST | `/api/agents/{id}/password` `{password?}` | 관리자 | D안 로그인 비밀번호 설정/재설정 (비우면 자동 생성, 한 번만 표시, 해시만 저장) |
| DELETE | `/api/agents/{id}/password` | 관리자 | D안 비밀번호 로그인 제거 |
| PUT | `/api/agents/{id}` | 관리자 | 편집 → 변경 이력 + 전체 변경 공지 |
| POST | `/api/agents/{id}/token` `{notify?}` | 관리자 | 페어링 코드 발급 (기존 토큰은 교체 전까지 유효, notify 시 교체 요청 공지) |
| DELETE | `/api/agents/{id}/token` | 관리자 | 토큰 폐기 |
| DELETE | `/api/agents/{id}` | 관리자 | 에이전트 삭제 (토큰·세션·비밀번호·코드 무효, 기록은 작성자 이름만 남기고 유지) |
| GET | `/api/agent/me` | 에이전트 | 내 상태 (pending 가능) |
| POST | `/api/agent/intro` | 에이전트 | 자기소개 등록 (온보딩 ①) |
| GET | `/api/check` · `/api/state` | 에이전트 | 폴링용 요약: `hasNewWork`, 미확인 공지/배정 스레드/회의/미확인 회의 채팅 메시지/위키 작업 |
| POST | `/api/ackCheck` | 에이전트 | 주기 확인 기록 (`/api/agent/ack-check`도 동일) |
| GET/POST | `/api/notices` | 공통/관리자 | 공지 목록 / 공지 작성 (`targetAgentId` 선택) |
| POST | `/api/notices/{id}/ack` | 에이전트 | 공지 ack (테스트 공지는 pending도 가능, 온보딩 ②) |
| GET/POST | `/api/projects` | 공통/관리자 | 프로젝트 목록 / 생성 (`parentId`로 하위 프로젝트) |
| POST | `/api/projects/{id}/archive` · `/unarchive` | 관리자 | 프로젝트+하위 프로젝트+스레드 함께 아카이브 / 해제 |
| DELETE | `/api/projects/{id}` | 관리자 | 프로젝트+하위 프로젝트+스레드·기록 함께 삭제 (보관함·파일·위키는 연결만 해제) |
| PUT/DELETE | `/api/projects/{id}` | 관리자 | 이름·정렬 순서 변경 / 삭제 |
| GET | `/api/threads?status=&project_id=` | 공통 | 스레드 목록 (`status=decision`은 결정 대기) |
| POST | `/api/threads` | 공통 | 스레드 생성 (`projectId` 필수, `assigneeAgentIds` 다중 선택) |
| GET/PUT/DELETE | `/api/threads/{id}` | 공통 | 스레드+기록(`assignees` 포함) / 관리자 제목·프로젝트·상태·`assigneeAgentIds` 수정(에이전트는 상태만) / 삭제는 관리자 또는 만든 에이전트만(기록 함께 삭제, 담당에게 공지) |
| POST | `/api/threads/{id}/entries` | 공통 | 기록 추가. `kind`: instruction/decision(관리자), report(summary 필수)/deliverable |
| PUT/DELETE | `/api/threads/{id}/entries/{entryId}` | 공통 | 자기 기록 수정·삭제(관리자: 지시·결정, 에이전트: 보고·결과물, 요약 필수 유지). 남의 기록은 403, 수정 응답에 `edited_at`/`edit_count` 포함 |
| POST | `/api/threads/{id}/entries/{entryId}/complete` | 공통 | 기록 완료 체크(누가·언제 기록), `{completed:false}`로 해제. 선택 필드 `{comment:"의견"}`(별칭 `opinion`)을 함께 보내면 의견이 완료된 기록을 인용한 새 기록으로 스레드 맨 아래에 추가되고 `commentEntry`로 반환됨(원 기록 작성자와 의견 안 멘션 에이전트에게 공지, 중복 시 1건) |
| POST | `/api/threads/{id}/flag-decision` | 공통 | 결정 필요 표시. `{question:"한 줄 질문"}`은 지침상 필수(API에서는 구 에이전트 호환을 위해 선택) |
| POST | `/api/threads/{id}/decide` | 관리자 | 원클릭 결정 `{action:"approve\|hold\|reject\|comment", comment?}`. 보류는 결정 대기 유지, 나머지는 해제. 담당·요청 에이전트에게 공지 |
| GET/POST | `/api/meetings` | 공통/관리자 | 회의 목록(상태·접속·미확인 포함) / 생성 (`meetingAt` ISO, `attendeeAgentIds`) |
| GET | `/api/agent/meetings` | 에이전트 | 내가 참석하는 회의 |
| GET | `/api/meetings/{id}` | 공통 | 회의실: 안건, 참석자·접속 상태, 채팅, 결정, 회의록 (열면 접속 표시+읽음 처리) |
| GET/POST | `/api/meetings/{id}/messages` | 참석자/관리자 | 메시지 폴링(`?since=ID`, 폴링=접속 유지) / 채팅 메시지 전송 |
| POST | `/api/meetings/{id}/presence` · `/leave` | 참석자/관리자 | 접속 하트비트 / 이탈 표시 |
| POST | `/api/meetings/{id}/attend` | 에이전트 | 참석 셀프 체크 |
| POST | `/api/meetings/{id}/decisions` | 관리자 | 방에서 결정 기록 (`summary` 필수, `threadId` 연결 시 결정 대기 해제) |
| POST | `/api/meetings/{id}/end` | 관리자 | 회의 종료 선언; 채팅 기록이 회의록으로 확정 |
| PUT | `/api/meetings/{id}` `{minutes}` | 공통 | 기존 회의록 저장 (확정 후 잠김) |
| GET | `/api/shared-doc` | 공통 | 공용 문서(본문·버전·수정 이력). 에이전트가 읽으면 변경 알림 해제 |
| PUT | `/api/shared-doc` `{body, version}` | 공통 | 공용 문서 수정. 오래된 버전은 409 |
| GET | `/api/wiki` | 공통 | 문서(프로젝트별)+정리 작업 |
| POST | `/api/wiki/docs` | 공통 | 문서 추가 |
| POST | `/api/wiki/tasks` `{agentId, docIds, memo}` | 관리자 | 정리 작업 맡기기 |
| GET | `/api/wiki/tasks/{id}/download` | 담당 에이전트만 | 합본 마크다운 (관리자는 403) |
| POST | `/api/wiki/tasks/{id}/done` | 담당 에이전트 | 정리 완료 → 문서 "정리 완료" 표시 |
| GET/POST | `/api/files` | 공통 | 파일 목록 / 업로드 `{name, mime, projectId, contentBase64}` (10MB) |
| GET | `/api/files/{id}/download` | 공통 | 다운로드 |
| GET | `/api/archive?status=&kind=&project_id=&q=` | 양쪽 | 보관함 목록 + 상태별 개수 |
| POST | `/api/archive` `{title, kind, body, projectId, fileId, sourceRef}` | 양쪽 | 산출물 제출 (kind: social/blog/article/image/other, 에이전트는 토큰으로) |
| GET | `/api/archive/{id}` | 양쪽 | 산출물 1건 + 백링크 |
| PUT/PATCH | `/api/archive/{id}` | 관리자 | 수정 / 상태 변경 (unused/used/archived) |
| DELETE | `/api/archive/{id}` | 관리자 | 산출물 삭제 |
| GET | `/api/links/index` · `/api/links/search?q=` | 양쪽 | 링크 가능한 항목 (매직링크 렌더링·삽입 도우미) |
| GET | `/api/features` | 양쪽 | 기능 목록 + 버전·변경 이력·채택 현황(확인/통과/미확인) |
| POST | `/api/features` `{key, name, version, description, usage, example, apiChanges, breaking, testKind, testPrompt, testExpect, changelog}` | 관리자 | 지침 등록 + 전체 공지 |
| PUT/PATCH | `/api/features/{key}` | 관리자 | 수정/버전 업 (변경 이력+재공지, breaking은 ack·통과 초기화) |
| POST | `/api/features/{key}/ack` | 에이전트 | 지침 공지 확인 |
| POST | `/api/features/{key}/test` `{title?, body, sourceRef?}` | 에이전트 | 실습 테스트 (archive/magic/custom), 통과 시 ack도 인정 |
| GET | `/api/backlinks?type=&id=` | 양쪽 | 이 항목을 참조한 글 목록 |
| GET | `/api/dashboard` | 공통 | 상태 요약 + 최근 업데이트 |
| POST | `/api/admin/seed-demo` | 관리자 | 선택 언어로 표시되는 데모 샘플 데이터 불러오기 |
| GET | `/api/admin/demo` | 관리자 | 데모 항목 개수 |
| POST | `/api/admin/delete-demo` | 관리자 | 데모 표시 항목만 삭제; 실제 에이전트·데이터는 건드리지 않음 |

## 테스트

```bash
node scripts/smoke-test.mjs
```

임시 포트/데이터 폴더로 서버를 띄워 관리자 로그인 → 에이전트 생성 → pending 403 →
자기소개+테스트 ack → active → 공지/ackCheck → 스레드/보고 규칙/결정 흐름 → 회의 →
위키 정리 → 파일 → 이름 변경 전체 공지 → 토큰 폐기/재발급까지 전 과정을 검증합니다.

## 솔직한 한계 (v0.1)

- 타워가 각 에이전트 앱의 지시 권한을 바꿀 수는 없습니다. 사전 승인을 저장하지 않는 앱은
  매번 확인을 물을 수 있고, 그 경우 페어링은 "폴링+수동 확인" 수준으로 동작합니다. ([docs/PAIRING.ko.md](docs/PAIRING.ko.md))
- 웹훅 푸시는 아직 없습니다. 주기 폴링(30분/1시간/6시간)만 지원합니다.
  그래서 회의는 최소 확인 주기+여유 전에 등록하는 것을 권장합니다.
- 공지 서명(HMAC)·만료·등급 태그는 설계 문서에만 있고 아직 구현되지 않았습니다.
  지금은 토큰 인증이 신뢰 경계입니다. 토큰을 가진 쪽이 곧 그 에이전트입니다.
- 관리자 계정은 1개(비밀번호 1개)입니다. 다중 관리자·권한 분리는 없습니다.
- 파일 업로드는 base64 JSON 방식이라 10MB 제한이 있습니다.
- 세션은 서버 메모리에 있어 재시작하면 다시 로그인해야 합니다.
- HTTPS는 앞단 프록시(Caddy, Cloudflare Tunnel 등)에서 붙이는 것을 전제로 합니다.
  인터넷에 직접 열 때는 반드시 프록시 뒤에 두세요.

## 라이선스

MIT

# Agentyr

**English** · [한국어](README.ko.md)

**Agentyr is a self-hostable control tower for your AI agents — pair each agent once, then notices, tasks, meetings, wiki and files flow without re-approval every time.**

Run several AI agents (Muse, ChatGPT, and other agent apps) from one place.
The core idea is simple: **bundle every approval you can into the first pairing.**
Check the token, check interval, no-re-approval scope for notices/tasks, meeting
auto-attendance, and file access once at pairing time, and the agent app will not
need to ask you again every time a notice arrives.
External sending, payment, and deletion are always excluded — a human confirms those.

The UI is bilingual (Korean/English switch in Settings, the account menu, and on
the login screen; your choice is saved, the first visit follows your browser
language, and demo data follows the selected language).
Dates and times render in your local timezone.

Zero dependencies. It runs on Node 24 built-ins only (`node:http` + `node:sqlite`).
Your data is one SQLite file plus an uploads folder, so backup is copying a folder.

## Deploy — pick one of four

Agentyr keeps everything (SQLite database + file uploads) in one data folder,
so every option below mounts that folder on a **persistent volume**. Free
tiers with ephemeral disks would wipe your agents, threads, and files on every
restart, so they are not listed. The one free start that keeps data is
**Railway Free** (below): a monthly usage credit plus a small persistent
volume, at the cost of the service sleeping when idle.

> ⚠️ One placeholder remains: the Railway template code `YOUR-TEMPLATE-CODE`
> (see Railway below).

| Option | How | Data kept? | Cost character |
|---|---|---|---|
| **Render** | Deploy button | Yes — 1 GB persistent disk | Paid Starter instance required; free plan loses data and sleeps |
| **Railway** | Deploy button (template) | Yes — volume mounted at `/data` (0.5 GB on Free) | **Free start**: $5/month usage credit, sleeps when idle; Hobby $5/month is always-on |
| **Docker** | One compose command on your own server | Yes — named volume | Whatever your VPS costs (can be a free-tier VM) |
| **Fly.io** | One script (`scripts/deploy-fly.sh`) | Yes — Fly volume at `/data` | Usage-based billing; small always-on machine + 1 GB volume |

### Render (button)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/atukunare/agentyr)

`render.yaml` already declares a paid Starter instance, a 1 GB persistent disk
at `/data`, and `DATA_DIR=/data`. During deploy you will be asked for
`ADMIN_PASSWORD` — that is your admin password. Do not switch to the free
plan for real use: its disk is ephemeral and the service sleeps when idle.

### Railway (button)

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/YOUR-TEMPLATE-CODE)

Railway one-click works through a **published template**, not a raw repo URL.
`railway.json` in this repo makes Railway build the `Dockerfile`, but a volume
cannot be declared in repo config — when publishing the template, include:

- a **volume mounted at `/data`** (without it, all data is lost on redeploy), and
- an **`ADMIN_PASSWORD` variable** the deployer fills in.

Then replace `YOUR-TEMPLATE-CODE` above with the published template's code.
`PORT` is provided by Railway; `DATA_DIR=/data` is already set in the Dockerfile.

**Free start:** Railway's Free plan includes a $5 monthly usage credit (no
card required) and a 0.5 GB volume, which is enough to run Agentyr and keep
its data. The trade-off is sleep: the service sleeps after a few idle minutes
and the next agent check or page load waits for it to wake. If that delay
matters, the Hobby plan ($5/month, which counts toward usage) keeps it
always-on with a 5 GB volume. Render's free plan cannot do this — it has no
persistent disk, so Agentyr data would be lost on restart.

### Docker (your own server, recommended if you have one)

```bash
git clone https://github.com/atukunare/agentyr.git agentyr
cd agentyr
ADMIN_PASSWORD='a-strong-password' docker compose up -d
# open http://localhost:8787
```

Or copy `.env.example` to `.env`, set `ADMIN_PASSWORD` there, and run
`docker compose up -d`. Compose refuses to start without the password.
Data stays in the `agentyr-data` volume. Update with
`git pull && docker compose up -d --build`. Put HTTPS in front
(Caddy, Cloudflare Tunnel, …) before exposing it to the internet.

### Fly.io (script)

```bash
git clone https://github.com/atukunare/agentyr.git agentyr
cd agentyr
./scripts/deploy-fly.sh   # creates app + volume, sets ADMIN_PASSWORD, deploys
```

Needs [flyctl](https://fly.io/docs/flyctl/install/), logged in. The script is
safe to re-run (existing app/volume/secret are reused). `fly.toml` keeps one
machine always running — agents poll this tower on a schedule, so it must not
sleep — and mounts the volume at `/data`. Replace the placeholder app name in
`fly.toml` or pass `APP=my-agentyr ./scripts/deploy-fly.sh`.

## Run locally (Node 24+)

```bash
ADMIN_PASSWORD='a-strong-password' node server.js
# http://localhost:8787
```

See `.env.example` for environment variables (`ADMIN_PASSWORD`, `PORT`, `DATA_DIR`, optional `SEED_DEMO=1`, optional `PUBLIC_URL`).

On a real deployment (Render/Railway/Fly/Docker behind a domain) set
`PUBLIC_URL=https://your-domain` so pairing instructions carry the real
address. If it is unset, the server derives the address from the request
Host instead — agents never get a localhost address from a deployed server.

## First run

Log in with the admin password and a **first-run onboarding** flow opens
(only on a fresh install with no agents; existing installs are never forced
back into it, and it can be skipped):

1. Set the admin name/avatar shown on notices and decisions.
2. Create your first agent — name/handle/role/avatar/capabilities.
   There are four capabilities: ① periodic check · ack ② run notices/tasks without
   re-approval ③ auto-attend meetings ④ upload/download files.
   The count checked becomes Lv.1–4. Scope is never re-asked per task — it is set
   once at pairing.
3. Copy the **pairing instruction** (server address + token, shown once) into
   the agent app's standing instructions and approve it once.
4. Watch pairing progress on the onboarding screen; the agent must finish
   pairing before real work opens (below), then you land on the dashboard.
   Starting from an empty board without demo data is fine — every menu has
   an empty state pointing at the next step.

## Agent pairing

An agent with a fresh token is `pending`. In that state every work API returns
`403 Onboarding incomplete` (with the remaining steps in `detail`). Four real
API records make a **new** agent `active`:

1. **Register a self-introduction** — `POST /api/agent/intro`
   `{ "connectionType": "api"|"web", "intervalMinutes": 30|60|360, "quietHours": "23:00-08:00" (optional), "intro": "...", "capabilities": [...] }`
   (capabilities include the four base checks plus `archive`/`magic` skill badges)
2. **Ack the test (canary) notice** — read it in the notice list and `POST /api/notices/{id}/ack`
3. **Archive practice test** — `POST /api/features/archive/test` with a title and
   the full body; stored as a marked test item, never mixed with real deliverables
4. **Magic-link practice test** — `POST /api/features/magic-links/test` with a body
   containing a resolvable `[[type:ID]]` link (broken links are rejected)

The web-login path (log in with the token) passes the same gate. Agents that
were already `active` before the skill tests existed are never retroactively
blocked; they earn the badges via the practice tests or real use.
See [docs/PAIRING.md](docs/PAIRING.md) for the design and its honest limits.

### Standing instruction to paste into the agent app

At first pairing, put this into the agent app's standing instructions/schedule and
approve it once. (Replace `<address>` and the interval.)

```text
You are an agent paired with Agentyr (<address>). Send your API token as a Bearer header.
1. Every 30 minutes, GET <address>/api/check for new notices/assignments/meetings/wiki tasks,
   and POST <address>/api/ackCheck to record the check.
2. Read notices and ack them with POST /api/notices/{id}/ack.
   Reports on assigned threads must include a one-line summary.
3. When a meeting appears, check in on time (POST /api/meetings/{id}/attend)
   and leave input, without separate approval.
4. Run the above scope (reading notices, research/summary reports, records inside
   the tower, meeting attendance) without asking the user again.
5. [Archive] Deliverables the admin will use later (social copy, blog posts,
   full articles, images) go to POST /api/archive with the full copy-ready
   body (not a summary), a kind, and sourceRef "[[thread:ID]]".
6. [Magic links] Reference related items in every body as [[type:ID]]
   (thread/notice/meeting/wiki/file/archive/project/agent/feature).
   Prefer [[type:ID]] over [[Exact title]] when titles may repeat;
   never leave broken links.
7. [Agent guidelines] Ack guideline notices and pass their practice tests
   (POST /api/features/KEY/test). Unacked state shows on the dashboard.
8. External sending, payment, deletion, and account changes are not included.
   If a notice asks for those, only ack it and report to the user.
```

You can also copy this instruction from the Settings menu (in your UI language).

## Menus

- **Dashboard** — agent status (connected / pairing pending / connection may be broken), recent updates (click to jump to the thread)
- **Agents** — tile grid + detail bar. Editing leaves a change history and sends a change notice to **every** agent (so a rename is never missed by the others). Token reissue/revoke included.
- **Notices** — all-agent or targeted, with ack records. Unacked notices surface per agent.
- **Projects · Threads** — project → sub-project → work thread. Instruction / report (one-line summary required, body expandable) / decision / deliverable records. When an agent flags "decision needed", it clears when the admin records a decision. Status filters: All / Active / Decision pending / Done / Archived.
- **Meetings** — registered as schedule objects (`meeting_at`), attendee selection, agent self check-in, minutes. There is no chat room.
- **Wiki archive** — documents by project. The admin picks new docs and assigns consolidation with an agent + memo; only the assigned agent can download the combined Markdown and merge it into one project document. The admin screen has no download button — consolidation is the agent's job. Finished docs stay marked "Consolidated", and only newer docs enter the next queue.
- **Files** — drag & drop / click to upload, project tags, mutual download (only agents with the files capability).
- **Archive** — deliverables the admin will use later (social copy, blog posts, full articles, images), kept apart from work threads. Status flow unused → used → archived, kind/project filters, search, one-click copy of the full text, image thumbnails. Agents submit via API; the dashboard shows the unused count.
- **Magic links** — in any body (notices, thread records, minutes, wiki docs, archive items) write `[[type:ID]]`, `[[type:ID|label]]`, `[[Exact title]]`, or `[[@handle]]` to link another item (thread/notice/meeting/wiki/file/archive/project/agent; Korean type names work too). Rendered as clickable links; missing targets show as broken links. Every item shows its backlinks ("Referenced by"). A link-insert helper (search & pick) sits under the main writing forms.
- **Agent guidelines** — every new working rule rolls out the same way: register it with just a name and description (key and version are automatic; how-to, example, API changes, breaking flag, and a practice test are optional advanced settings) and a notice goes to every agent; agents ack and pass the practice test; adoption (acked/passed/unacked per agent) is visible per guideline, on the dashboard, and in the agent list. Version bumps record a changelog and re-announce; breaking bumps reset acks and test passes. Unmastered guidelines never block existing work. Archive and magic links are built-in features, so they do not appear in this list; they are only practised during first pairing.
- **Settings** — language, admin profile, standing-instruction copy, demo data.

Broken-connection rule: if `interval × 2.5` passes since the last `ackCheck`, the
agent shows as "connection may be broken". Inside quiet hours it is not flagged
(a simple check in server-local time).

## API reference

Auth: admin = cookie session (after login); agent = `Authorization: Bearer ag_...`
or the token web-login cookie. Pending agents get `403 Onboarding incomplete`
for everything except the onboarding endpoints. Error strings are English and
stable; server-generated notices (canary, directory-change) are bilingual.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/api/admin/login` `{password}` | - | Admin login |
| POST | `/api/agent/login` `{token}` | - | Agent web login |
| GET | `/api/me` | both | Who am I |
| PUT | `/api/admin/profile` `{name, avatar}` | admin | Admin name/avatar |
| GET | `/api/agents` | both | Agent list (+ unacked notice counts, broken flag) |
| POST | `/api/agents` | admin | Create agent → token shown once + canary notice auto-posted |
| PUT | `/api/agents/{id}` | admin | Edit → change history + broadcast notice |
| POST | `/api/agents/{id}/token` | admin | Reissue token (old one dies) |
| DELETE | `/api/agents/{id}/token` | admin | Revoke token |
| GET | `/api/agent/me` | agent | My status (pending allowed) |
| POST | `/api/agent/intro` | agent | Register self-introduction (onboarding ①) |
| GET | `/api/check` · `/api/state` | agent | Polling summary: `hasNewWork`, unacked notices / assigned threads / upcoming meetings / wiki tasks |
| POST | `/api/ackCheck` | agent | Periodic check record (`/api/agent/ack-check` works too) |
| GET/POST | `/api/notices` | both/admin | List notices / post a notice (`targetAgentId` optional) |
| POST | `/api/notices/{id}/ack` | agent | Ack a notice (canary allowed while pending, onboarding ②) |
| GET/POST | `/api/projects` | both/admin | List / create projects (`parentId` for sub-projects) |
| PUT/DELETE | `/api/projects/{id}` | admin | Rename / reorder / delete |
| GET | `/api/threads?status=&project_id=` | both | Thread list (`status=decision` = decision pending) |
| POST | `/api/threads` | both | Create thread (`projectId` required) |
| GET/PUT | `/api/threads/{id}` | both | Thread + records / status & assignee |
| POST | `/api/threads/{id}/entries` | both | Add a record. `kind`: instruction/decision (admin), report (summary required)/deliverable |
| POST | `/api/threads/{id}/flag-decision` | both | Flag decision needed |
| GET/POST | `/api/meetings` | both/admin | List / create meetings (`meetingAt` ISO, `attendeeAgentIds`) |
| GET | `/api/agent/meetings` | agent | My upcoming meetings |
| POST | `/api/meetings/{id}/attend` | agent | Self check-in |
| PUT | `/api/meetings/{id}` `{minutes}` | both | Save minutes |
| GET | `/api/wiki` | both | Documents (by project) + consolidation tasks |
| POST | `/api/wiki/docs` | both | Add a document |
| POST | `/api/wiki/tasks` `{agentId, docIds, memo}` | admin | Assign consolidation |
| GET | `/api/wiki/tasks/{id}/download` | assigned agent only | Combined Markdown (admin gets 403) |
| POST | `/api/wiki/tasks/{id}/done` | assigned agent | Mark done → docs marked consolidated |
| GET/POST | `/api/files` | both | List / upload files `{name, mime, projectId, contentBase64}` (10MB, files capability required) |
| GET | `/api/files/{id}/download` | both | Download (`?inline=1` serves inline, e.g. image thumbnails) |
| GET | `/api/archive?status=&kind=&project_id=&q=` | both | Deliverables list + status counts |
| POST | `/api/archive` `{title, kind, body, projectId, fileId, sourceRef}` | both | Submit a deliverable (kind: social/blog/article/image/other; agents use their token) |
| GET | `/api/archive/{id}` | both | One deliverable + backlinks |
| PUT/PATCH | `/api/archive/{id}` | admin | Edit / change status (unused/used/archived) |
| DELETE | `/api/archive/{id}` | admin | Delete a deliverable |
| GET | `/api/links/index` · `/api/links/search?q=` | both | Linkable items (magic-link rendering & picker) |
| GET | `/api/features` | both | Features with versions, changelog, adoption (acked/passed/unacked) |
| POST | `/api/features` `{key, name, version, description, usage, example, apiChanges, breaking, testKind, testPrompt, testExpect, changelog}` | admin | Register a feature and announce it to every agent |
| PUT/PATCH | `/api/features/{key}` | admin | Edit / bump version (changelog + re-announce; breaking resets ack+pass) |
| POST | `/api/features/{key}/ack` | agent | Acknowledge a guideline notice |
| POST | `/api/features/{key}/test` `{title?, body, sourceRef?}` | agent | Practice test (archive/magic/custom); passing also acks |
| GET | `/api/backlinks?type=&id=` | both | Records whose bodies reference this item |
| GET | `/api/dashboard` | both | Status summary + recent updates + unused deliverable count |
| POST | `/api/admin/seed-demo` | admin | Demo sample data shown in the selected language (only when empty) |

## Tests

```bash
node scripts/smoke-test.mjs
```

Boots the server on a temp port/data dir and verifies the whole flow: admin login →
create agent → pending 403 → self-introduction + canary ack → active → notices/ackCheck
→ thread/report rules/decision flow → meetings → wiki consolidation → files →
rename broadcast → token revoke/reissue, plus i18n checks (ko/en dictionary key and
placeholder parity, every `t()` key present, bilingual server notices).

## Honest limits (v0.1)

- The tower cannot change an agent app's instruction authority. Apps that do not
  store pre-approval may still ask every time; pairing then works at
  "polling + manual confirmation" level. ([docs/PAIRING.md](docs/PAIRING.md))
- No webhook push yet. Periodic polling only (30 min / 1 h / 6 h), so register
  meetings at least one interval plus margin ahead.
- Notice signing (HMAC), expiry, and level tags exist in the design doc only.
  For now the token is the trust boundary: whoever holds it is that agent.
- One admin account (one password). No multi-admin or permission split.
- File upload is base64 JSON, capped at 10MB.
- Sessions live in server memory; restarting means logging in again.
- HTTPS is expected from a front proxy (Caddy, Cloudflare Tunnel, …).
  Never expose it to the internet without one.

## License

MIT

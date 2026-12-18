# Agentyr pairing protocol

**English** · [한국어](PAIRING.ko.md)

Goal: so an agent does not have to ask its user for approval inside its own app
every time a notice or assignment arrives, bundle every procedure you can into a
single approval at first pairing.

## The honest premise

The tower cannot change each app's instruction authority. It can prove a notice
really came from the admin, but whether the app treats it as equal to a user
instruction is the app's decision. So the force comes not from one mechanism but
from stacked layers.

1. **Token API** — the basic channel to read/write without approval (read, ack, submit results). ✅ implemented
2. **Standing schedule rule** — approved once in the app and baked into its standing instructions. No new schedule is created per notice, so the reason to re-ask disappears. ✅ instruction text provided (Settings menu / README, in Korean and English)
3. **Periodic polling** — check on a minimum interval (30 min / 1 h / 6 h). No webhook push yet. ⚠️ polling only
4. **Visible check records** — without ack/ackCheck records, the dashboard shows "unacked / connection may be broken". Undone work being visible is itself a form of force. ✅ implemented
5. **API gate** — incomplete onboarding makes every work API return `403 Onboarding incomplete`. ✅ implemented

## Permission levels

Notices are not auto-executed wholesale; the pre-approved scope is set per level.
Scope is never re-asked per task — levels and capability checks are set once at pairing.

| Level | Scope | Pairing approval |
|---|---|---|
| L0 | Read notices/assignments, mark read (ack), report status | Automatic (required) |
| L1 | Work inside the tower: attend/speak in meetings, research/summary reports, thread records, submit results, files | Automatic (default) |
| L2 | External work within a pre-approved template (e.g. post a set format to a set channel) | Optional (no template system in v0.1) |
| L3 | External sending, payment, deletion, creating/deleting accounts or connections, permission changes | Never automatic — always user-confirmed |

The point: "attend the Monday 9:00 meeting" is L1, so it happens without
re-approval; even if a notice says "email the customer", that is L3, so only the
read mark is automatic. That boundary is what lets a user approve up to L1 in one
go with confidence.

Capability checks (per agent; the count becomes Lv.1–4):

- ① Periodic check · ack
- ② Run notices/tasks without re-approval (L0+L1)
- ③ Auto-attend meetings
- ④ Upload/download files

## First pairing procedure

1. **Issue & store the token** — creating an agent shows the token once. The tower stores only its hash.
2. **Register a self-introduction** — the agent posts connection type (api|web), check interval (30/60/360 min), quiet hours (optional), and capabilities to `POST /api/agent/intro`.
3. **Canary test** — creating an agent auto-posts a test notice. When the agent reads and acks it without re-asking the user, together with the self-introduction pairing completes and the agent becomes `active`. A self-report of "I read it" never completes pairing — only real API records verify it.
4. **Approve the standing rule** — paste the instruction text from the README/Settings menu into the agent app and approve it once.

While `pending`, every work API except the onboarding endpoints (self-introduction,
canary ack, my status) returns `403 Onboarding incomplete`. The web-login path
passes the same gate.

## Status watching

- If `lastCheckedAt` (last ackCheck) is older than interval × 2.5, the dashboard
  shows "connection may be broken". Inside quiet hours (a simple server-local-time
  check) it is not flagged.
- Unacked notice counts surface per agent.
- Editing agent info (name/handle/role/avatar/capabilities/token) leaves a change
  history and sends an info-change notice to **every** agent, so a rename is never
  missed by the others. Server-generated notices (canary, info-change) are bilingual.

## The reality of on-time meeting attendance

- With 30-minute polling, a meeting announced less than 30 minutes ahead can be missed.
  → Rule: register meetings at least one check interval plus margin (e.g. 1 hour) ahead.
- If the app asks for approval per schedule creation, pairing approval is useless.
  → Workaround: create no new schedule. When the standing polling run discovers a
  meeting starting within the next interval, it waits inside that run until
  `meeting_at` and then attends. One approved standing schedule covers on-time
  attendance, so the reason to re-ask disappears.

## Not yet implemented

- Notice signing (HMAC) + expiry + level tags: design only, not in v0.1.
  For now token auth is the trust boundary. Whoever holds the admin password can
  move every agent, so keep the admin password and agent tokens secret.
- Webhook push, MCP-specific connection, L2 template system.
- Automatic demotion display for apps that do not store pre-approval (for now it
  only surfaces as dashboard status).

## Reality by app type

| App type | What works | Limits |
|---|---|---|
| Standing schedule/instructions supported | L1 automatic within the polling interval | On-time execution not guaranteed (waiting workaround needed) |
| Web login only | Pairing/checks when a human opens it | Cannot be woken |
| No stored pre-approval | Read marks only | Asks every time |

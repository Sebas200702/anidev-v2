# party-rooms-backend — synchronized party rooms for every media kind (backend only)

Objective: ship the server side of party mode that `unified-media-player` (S9, §2.7, phase F11) expects, for ALL media kinds (episode, music, trailer, manga), without waiting for the player UI. Branch: `feat/party-rooms` (from `Sebas200702/feat-complete-backend-roadmap`). Strategy: `ask-on-risk`. Runner: `bun run test` (Vitest); gate `format → check → check:types → test → build`. Replaces the earlier `watch-rooms-backend` plan.
Product name: **AniParty** (decided by the user, L8). Technical names use the player's own term `party`.

## Specs

Sources: `docs/research/unified-media-player.md` §2.1, §2.3, §2.7, §2.8-E, §7 (newer, approved 2026-12-12) and `ARCHITECTURE.md` §3.3, §4 (older). Where they differ, the player document wins; the difference is logged. Assumptions are marked.

- S1. Rooms are media-kind agnostic: no `scope` column. An item is a `MediaItem` DTO (`kind: 'episode' | 'music' | 'trailer' | 'manga'`, `resourceId`, serializable payload) and **never carries a signed URL**; every client resolves its own sources.
- S2. Durable state in PostgreSQL: `party_room` (invite `code` unique, owner, `access_type` public|invite|password, `password_hash`, `is_active`, `revision`) and `party_member` (`UNIQUE(room_id, user_id)`, role, `joined_at`, `last_seen_at`).
- S3. `password_hash` is server-only and never part of the public column projection; the password is verified on the server.
- S4. Roles `host` / `dj` / `listener` with per-command permissions (player §2.7). Exactly one host; host leaves → the oldest active member becomes host.
- S5. Commands arrive as `{ id, actorId, issuedAt, baseRevision, type, payload }` (player §2.7). The server is the sequencer: checks role permission, dedupes by command `id`, assigns the next `revision`, rebroadcasts. A stale `baseRevision` is rejected with the current revision.
- S6. Live playback state in Dragonfly: `{ uid, status, positionAt: { position, wallClock }, rate }` (player §2.7). Zero PostgreSQL writes per playback tick. Position is derived on any clock, no `timeupdate` streaming. For manga, `position` means page index (assumption).
- S7. Clock sync: the server exposes its wall clock so clients can compute offset and RTT (player §2.7 "NTP-style").
- S8. Events go out on Dragonfly Pub/Sub `party:room:{id}:events` and reach clients over SSE `GET /api/party-rooms/:id/events`; writes are REST `POST`. This satisfies the player's `QueueTransport { send, onRemote }` and keeps ARCHITECTURE decision D9 (SSE, not WebSocket).
- S9. Heartbeat every 25 s; rooms without activity for more than 5 min close (`is_active = false`).
- S10. (Assumption) Routes live under `/api/party-rooms`, are addressed by the public room `code` (the serial id never leaves the server), need a session to create/join/write, and follow the existing envelope, rate-limit buckets and error mapping.
- S4a. (Assumption) Default permissions: host = everything; dj = playback + queue; listener = read-only. Wrong password or missing role → 403 (`authForbidden`); unknown room → 404; closed room → 409.
- S11. Drift correction is client-side and belongs to the player (F11). The backend only guarantees an authoritative playback state. Thresholds follow the player document (seek above 0.5 s, otherwise `playbackRate` ±3 %), not the older 2.5 s / ±0.08 in ARCHITECTURE.
- S12. Out of this change: chat, reactions and polls (separate change); applying the shared queue reducer on the server, which needs the player's pure reducer from phase F0 (not started).
- S13. Parallel work: another developer is building the unified player. This change owns only `src/domains/party/**`, the `party_*` tables and its routes; it never edits `src/domains/player/**`, `docs/research/unified-media-player.md` or `odd/tasks/unified-media-player.md`. Shared files (`src/lib/db/schemas/index.ts`, `src/config/public-routes.ts`, rate-limit config, `src/lib/cache/config.ts`) only get appended lines. The server defines its own Zod schemas for the command envelope and playback state; it does not import from `@player`.

## Tasks

- [x] T1 · S1 S2 S3 S4 · inline · tables `party_room`, `party_member` + relations + migration `0030` (generated, not applied to any shared DB). Evidence: applied on a throwaway DB in the local container; password/access, unique code, one-host, unique member, role and cascade constraints verified; `check:types` and Biome pass. Commit: see `git log` (feat(db) party tables).
- [x] T2 · S3 S4 S4a S10 · inline · room repository (create + host atomically, code-collision retry, public/secret lookups, listing), public column projection without `password_hash`/id, role policy, room code + scrypt password helpers, `PARTY_ROOM_*` error codes. Risk: item 2 (password/guards). Evidence: RED observed (4 files, missing modules) then GREEN; 8 integration tests on a throwaway Postgres with all 31 migrations; Biome + `check:types` pass; full unit suite shows 5 failures in `search/filter-collapse-script`, reproduced on base `21dc2d47` (pre-existing). Member repository moves to T5.
- [x] T3 · S6 · inline · playback state: strict Zod schema (`status` opaque, `'playing'` advances), `derivePosition`, Dragonfly store (key `party:room:{code}:playback`, idle TTL, uses `redis` directly so failures surface as 503 `CACHE_ERROR` instead of degrading silently like the generic cache primitives). Evidence: RED (3 files, missing modules) then GREEN; 2 integration tests on the local Dragonfly; Biome + `check:types` pass. The server-time endpoint (S7) moves to T5 with the REST routes.
- [x] T4 · S8 · inline · event envelope schema (`command|playback|members|closed`, strict), publisher, in-process hub (one shared subscriber per process, channel subscribed only while it has handlers), SSE framing and stream (subscribes BEFORE reading the snapshot and holds back live events so none is lost; keep-alive; unsubscribes on abort/cancel/`closed`). Evidence: RED (3 files) then GREEN; 3 integration tests on the local Dragonfly (delivery, room isolation, SSE snapshot then live). Found and fixed via integration: `redis.duplicate()` inherits `lazyConnect`/`enableOfflineQueue:false` from the shared client, so the subscriber is overridden to connect and queue. The HTTP route `GET /api/party-rooms/:code/events` moves to T5, because it needs the membership check.
- [ ] T5 · S2 S4 S9 S10 · inline · room REST: create, list, get, join, leave, heartbeat, role change, close
- [ ] T6 · S5 · inline · command sequencer (permissions, idempotency, revision, stale rejection)
- [ ] T7 · S4 S9 · inline · host transfer + inactivity sweeper
- [ ] T8 · S5 S12 · BLOCKED on the other developer's player F0 · apply the shared queue reducer, snapshot for late joiners
- [ ] T9 · S13 · inline · `docs/specs/party/spec.md`, ROADMAP/ARCHITECTURE sync, public-routes + rate-limit config, plus a short contract note for the player developer (`docs/specs/party/player-contract.md`: SSE+POST instead of WS, drift 0.5 s / ±3 %, roles, endpoints). Their docs are not edited.

## Log

- L1 (2026-12-12) user: "vamos a hacer un nuevo cambio" / "No existe el bloquente de que el player se esta construyendo el player integral"
- L2 (2026-12-12) user: "otra cosa importante es que el nombre de wathc togeder es de tatakai me gustaria tener uno propio"
- L3 (2026-12-12) user: "Listo vamos con esa empieza la implementacion , pero tene en cuenta que es basado en el reproductor integra ose debe servir para todo"
- L4 (2026-12-12) evidence: `unified-media-player` F0 (queue reducer, commands, store) is `pending`; no `src/domains/player` exists on master. So T8 cannot start; T1–T7 and T9 do not depend on it.
- L5 (2026-12-12) divergences found between the two sources: transport (player doc says WebSocket, ARCHITECTURE D9 says SSE + Dragonfly Pub/Sub), drift thresholds (0.5 s / ±3 % vs 2.5 s / ±0.08), roles (host/dj/listener vs `is_host`), kinds (4 kinds vs `anime|music`), queue storage (reducer state vs `watch_room_queue` rows). Decisions: S8, S11, S4, S1, S12.
- L7 (2026-12-12) user: "Ten en cuenta que se esta trabajando en paralelo otro desarrollador esta construyendo el player unificado" → S13 added; T8 and T9 adjusted. Checked `origin/feat/player-spike` and `origin/docs/player-mockups`: no overlap with `party_*` tables or a `party` domain.
- L8 (2026-12-12) user: "AniParty continua la implementacion" → product name fixed as AniParty.
- L6 (2026-12-12) assumption: "esa" in L3 left the product name ambiguous; chat/reactions/polls deferred as recommended earlier. Both are cheap to revisit.

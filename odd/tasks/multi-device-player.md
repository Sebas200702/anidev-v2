# multi-device-player

Objective: two player tabs must never overwrite each other's playback state. Branch `feat/multi-device-player`. Delivery: ask-on-risk. Runner: Vitest (`bun run test`).

## Specs

- S1: Anonymous (no session): player queue/playback state is isolated per tab. "funciona con sesion storage".
- S2: Logged-in: Spotify-Connect-like. "un dispositivo unico para la reproducion y los otros puede controlar el playback". Exactly one active device plays; every other tab/device of the same user is a remote control (play/pause/seek/queue/jump) of it.
- S3: Original bug to eliminate: "si tengo dos pestañas abiertas del reproductor el estado de reproduccion se pisa y pasan inconsistencias grabes como que un capitulo de otro anime se cuele en otro anime".
- S4: Shared prefs/progress in localStorage must not lose updates across tabs (assumption, derived from audit: whole-object last-writer-wins on prefs, read-modify-write on progress map).

## Tasks

- T1 (S1,S3,S4) route: delegated. Queue snapshot moves to `sessionStorage` (`services/persistence/service.ts`); prefs merged/synced across tabs via `storage` event; local progress map write is merge-on-write; page-seed guard so a hydrated queue whose current item is another anime never gets the page's next-episode enqueue. Commit: pending
- T2 (S2) Server: per-user device session (Dragonfly state `device:user:{userId}:*`, active device lease + transfer, command sequencer w/ revision CAS, SSE events, heartbeat, rate-limit bucket), modelled on `src/domains/party`. Commit: pending
- T3 (S2) Player: playback commands (play/pause/seek/rate), `DeviceSessionTransport` implementing `QueueTransport`, `isAuthenticated` signal into `MediaShell`. Commit: pending
- T4 (S2) UI: device picker + "playing on X" remote mode for non-active tabs. Commit: pending

- T5-T9 (S5) route: delegated, 5 parallel writers (disjoint surfaces): SHELL / EPISODE / TRAILER / MUSIC / MANGA mockup-vs-implementation parity. Commit: pending

## Log

- L4 (2026-12-12): "tabien contrasta 1 a 1 el mockup del player con el estado actal no se parecen en mucho coloca a varios agentes a corregirlo" → S5: implemented player UI must match `docs/mockups/player/*.html` + `shared-patterns.md` (source of truth) 1:1 (layout, tokens, typography, spacing, controls). Prior commits on this branch: 50947fd7 (fullscreen bar z-index), 35f9c8b7 (menu auto-flip), 6ad541bd (T1 done).

- L1 (2026-12-12): "acabo de encontrar un bug serio si tengo dos pestañas abiertas del reproductor el estado de reproduccion se pisa y pasan inconsistencias grabes como que un capitulo de otro anime se cuele en otro anime evitemos que entren en conflicto"
- L2 (2026-12-12): "No podemos resolverlo de esta manera sin sesion funciona con sesion storage y con sesion iniciada funciona como spotify un dispositivo unico para la reproducion y los otros puede controlar el playback"
- L3: audit evidence: queue key `anidev:player:queue` written on every change + `pagehide` (persist.ts:21-30), never read via `storage` event; hydration in initial.ts:27 never validated vs page malId (use-dock.ts:46-60). Seam for remote: `setTransport` / `QueueTransport` (dispatch.ts:36). Reuse: party cache/sequencer/events/hub.

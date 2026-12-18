# Per-account local watch/read progress

Branch: `fix/per-account-local-progress` (off `origin/master`). Delivery: ask-on-risk. Tests: `bun run test` (vitest), `bun run check`, `bun run build`.

## Specs

User report (verbatim): "hay un bug y es que dos cuentas en un mismo dispositivo el historial de visualizacion entra en conflico y se sincroniza en ambos"

Evidence: episode progress is stored under one global `localStorage` key `LOCAL_PROGRESS_KEY` (`src/domains/player/engines/episode/progress/local.ts`, read by `src/domains/search/components/continue-shelf/local.ts`); manga progress uses unscoped per-title keys (`src/domains/player/engines/manga/progress/service.ts` + `sync`). Nothing in the key identifies the account, so two accounts on one device share and sync each other's history.

- S1: Every device-local progress/history store (episode progress, continue-shelf, manga progress and its sync queue, and any other local watch/read history found) is namespaced by account: `…:user:<userId>` when signed in, `…:guest` when signed out. Reads, writes and server sync only ever touch the current account's namespace.
- S2: Switching account or signing out never shows or uploads another account's local progress; signing in as B after A on the same device starts B from B's own namespace (plus B's server data).
- S3 (assumption, conservative): legacy unscoped data has no known owner: it is moved to the `guest` namespace once and is never automatically synced to any account.
- S4: Existing behaviour for a single account (resume, continue shelf, sync) is unchanged.

## Tasks

- T1 [S1-S4]: delegated writer (context reason: several stores + sync paths to map), Risk: item 1 (persisted local format change) + item 2 (data isolation between accounts) — independent verifier after checks.

## Log

- L1 (2026-12-18): "hay un bug y es que dos cuentas en un mismo dispositivo el historial de visualizacion entra en conflico y se sincroniza en ambos"

- L2 (2026-12-18): user purged prod watch_progress for both test accounts (10 rows) — "borra sin respaldo simplemente era pruebas del historial".
- L3 (2026-12-18): T1 done (writer). Verifier PASS S1-S4, no blockers; test 9048 pass, check exit 0, build ok. Follow-ups: cross-tab stale shell owner, prefix param required in collectProgress, moveChapters keep newer value, queue key unscoped.

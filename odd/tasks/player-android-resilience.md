# Player resilience on Android: hidden tabs, restored tabs, silent React crashes

Branch: `fix/player-android-resilience` (off `origin/master` 0c1390aa). Delivery: ask-on-risk. Tests: `bun run test` (vitest), `bun run check`, `bun run build`.

## Specs

User request (verbatim): "busca la causa para corregirlo yo ceerre la app, y l avolvi a abrir y seguia asi, que hiciste para solucionarlo y corrigelo en codigo para que no se repita". Earlier: "dañaste todo el reproductor ya no funciona no carga ni siquiera da eror", "no funciona en mi android porque ?".

Evidence (TECNO POVA 5, Android 14, Chrome 159, via adb + CDP, 2026-12-18):

- E1: With the tab hidden (`document.visibilityState === 'hidden'`, user in another app), Chrome defers media loading: `<video>` stays `networkState=2, readyState=0` with no media request. The player still treats it as a stalled source and fails over (animegratis → jkanime → animeav1) silently.
- E2: The page had thrown `Minified React error #185` (Maximum update depth exceeded) at `react-runtime` `hi`/`pi` earlier in that tab; the player showed no error and no progress. Closing and reopening Chrome restored the broken tab state. A hard reload (`Page.reload ignoreCache`) fixed it.
- E3: With the tab visible, playback works: mp4 ready in ~9-11 s, plays after tap.

- S1: The playback watchdog / stall detection / automatic failover never counts time while the document is hidden (or frozen); on return to visible (`visibilitychange`, `pageshow` with `persisted`, `resume`), if the current source never became ready it restarts loading the same source instead of failing over immediately.
- S2: A React render crash inside the player (any error, including #185) never leaves a silent frozen player: an error boundary around the player island shows an error state with a "Retry" action that remounts the player (and a reload fallback). The error is reported through the existing error/telemetry path if one exists.
- S3: Find the root cause of the maximum-update-depth loop in the player (start with code changed by PR #286: `late-language.ts`, `open-playback.ts`, `episode-controls.ts`, `language-choice.ts`, `switch/pick-language.ts`, and failover/source-switch paths: effects or store subscriptions that set state on every render, or failover/switch callbacks that re-trigger each other). Fix it with a RED test reproducing the loop. If the cause cannot be proven, report the candidates with evidence instead of guessing.

## Tasks

- T1 [S1-S3]: delegated writer (context reason: unfamiliar player engine, long exploration), Risk: item 4 (async ordering / lifecycle events) — independent verifier after checks.

## Log

- L1 (2026-12-18): "busca la causa para corregirlo yo ceerre la app, y l avolvi a abrir y seguia asi, que hiciste para solucionarlo y corrigelo en codigo para que no se repita"
- L2 (2026-12-18): What fixed it on the phone: bringing Chrome to the foreground and a hard reload of the tab (cache-bypassing). Cold episode (Naruto 137) on visible tab: ready in 9 s, no exception.

- L3 (2026-12-18): T1 done. #185 root cause: services/enhance/runtime.ts useEnhanceCaps built a new object inside the zustand selector when isRemote (Cast/Remote Playback) → fixed with separate selects + useMemo (RED test). Verifier: S2/S3 PASS, S1 Required (double reload on bfcache restore, throwing onResume) → fixed, rechecked: 24/24 focused tests, suite 9034 pass, check + build ok.

# Playback language preferences: honor late-arriving sources

Branch: `feat/playback-language-prefs` (worktree `~/Projects/anidev-v2-playback-prefs`, off `origin/master` 9192c080). Delivery: ask-on-risk. Tests: `bun run test` (vitest), `bun run check` (biome), `npx astro check`, `bun run build`.

## Specs

User request (verbatim): "un tema importante tambien que detecte en las fuentes y es que la prioridad es fija segun la fuente pero no tiene en cuenta las preferencias del usuario" and "si haz las correciones para que la mayor cantidad de fuentes funcione y ten en cuenta lo de las preferencias deidioma".

- S1: When the episode's playback is still `pending` and a later poll brings a language option that matches the viewer's preferences (`readPrefs().language`: `preferred` via `episodeLanguageTag`, `fallback`, `audio` sub/dub) better than the option chosen at open, the player moves to it, unless the viewer picked a language/server by hand for this episode or a per-title saved choice (`readLanguagePref`) exists. "Better" uses the same ranking as `chooseInitialLanguage` (no second ranking).
- S2: The move is automatic only while the viewer is near the start (current time ≤ 15 s, not held for the resume prompt); it keeps the playback position. Later than that, the in-app chooser (`askChoice`, never `window.confirm`) offers the new option once per episode; dismissing it keeps the current option.
- S3: The "Ask me" chooser (`askLanguage`, `needsLanguageChoice`) does not fire while playback is still `pending`; it is evaluated when polling ends (or when a preferred option arrives, which makes it unnecessary).
- S4: Behaviour with complete (non-pending) playback is unchanged.

Non-goals: stream proxy egress (anidev fetches upstream directly via `pinnedFetch`, so uqload hosts already work; the 403 was only on WARP/Webshare egress of the scraper), new settings fields, DB migrations.

## Tasks

- T1 [S1-S4]: Done — delegated writer; independent verifier found blocker B1 (stale poll cleared the next load's pending flag), fixed in one correction batch with RED→GREEN probe P2 + P1 `isSwitching` regression; recheck by parent: 18/18 late-language tests. `bun run test`: 9015 pass, 333 skip; `bun run check` 0 errors; `bun run build` ok; `astro check` not runnable (TS 7). Risk: item 4.

## Log

- L1 (2026-12-18): "un tema importante tambien que detecte en las fuentes y es que la prioridad es fija segun la fuente pero no tiene en cuenta las preferencias del usuario"
- L2 (2026-12-18): "si haz las correciones para que la mayor cantidad de fuentes funcione y ten en cuenta lo de las preferencias deidioma"
- L3: Exploration: master already has global prefs (`player.language.preferred|fallback|audio`, synced to `profile.settings` JSONB) and `chooseInitialLanguage` handles `audio='dub'`. Gap: `open-playback.ts` `waitForSources` settles on the first poll with sources and `chooseOption` runs once ("never changed automatically"); later polls only `publishSelection`. The scraper resolves in `first` mode, so Spanish dubs (latanime, animegratis via new egress routes) often arrive in later polls and are never selected.

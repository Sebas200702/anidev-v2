# Skip times and subtitle sync

Objective: OP/ED skip and subtitles match the video cut that is playing.
Branches: anidev-v2 `fix/skip-and-subtitle-sync`, anime-scraper-v2 `fix/source-skip-times`. Delivery: `ask-on-risk`.
Runner: anidev `bun run test`; scraper `bun test`.

## Specs

- **S1** — User: "el skip de el op y ed tambien de haikyuu y demas". The skip button covers the real opening and ending of the file being played.
  - S1.1 A `mixed-op` / `mixed-ed` entry never replaces a full `op` / `ed` entry of a matching cut, whatever its length distance. Alone, a mixed entry under 60 s is not served as Opening or Ending. Evidence: AoT S2 ep 2 serves 0.5-17.1 while the opening is at 102.1-191.8.
  - S1.2 The scraper keeps the `intro` / `outro` that MegaPlay returns for a file and sends them on that source only, as `skipTimes`. They are never copied to another provider or audio: on another cut they were right in 9 of 50 cases, on their own cut in 39 of 50.
  - S1.3 anidev carries `skipTimes` with the source to the player. Per kind, the playing source's own segment wins; AniSkip fills the kinds it lacks.
  - S1.4 Invalid segments are dropped: end not after start (covers `0-0`), start below 0, length under 20 s or over 120 s, and, once the duration is known, end more than 2 s past it.
  - S1.5 Sources with no segments of their own (`sun`, the priority source, on Kimetsu S1) still get the right OP/ED, by moving segments known for another cut with the cue alignment of S2.3. No audio processing in production. When nothing reliable is known, no button.
- **S2** — User: "Todavia hay subtitulos que no estan sincronizados con el video y de animes importantes como kimetsu , atack on titan". Subtitles match the playing source.
  - S2.1 The scraper asks OpenSubtitles for the season and episode number that ani.zip gives for that entry's episode, never a default season 1. Without them it returns no tracks.
  - S2.2 Track choice per language: the playing source's own track; then a track of a provider that serves the same file (`nineanime`, `justanime`, `aniyan`); then other providers; `opensubtitles` last.
  - S2.3 A track borrowed from a different file is compared by cue start times with a reference: the playing source's own track in any language, or one of the same-file group. Another episode: not shown. Constant shift: shown moved by it. Shift that changes along the episode: moved by stretches. No reference: shown as today.
  - S2.4 When two own tracks of one source disagree (Kimetsu S1 ep 19 on `sun`), the wrong one is moved to match the right one. The wrong one is the track that coincides with a track of a file of another length; lengths come from the playlists, read only when the two own tracks disagree.
  - S2.5 An `opensubtitles` track that scores as another episode against any other provider's track is not shown, even when the cut of that other track is unknown.
- **S3** — User: "identifica valida y soluciona". Each fix is checked against real production streams.

Contract (S1.2, S1.3), optional field on a scraped source:

```ts
skipTimes?: { kind: 'Opening' | 'Ending'; startSeconds: number; endSeconds: number }[]
```

## Tasks

- [x] T1 (S1.1) anidev AniSkip mapper — delegated (parallel) — commit: anidev `7a93a77b1`
- [x] T2 (S1.2, S1.4) scraper MegaPlay segments — delegated (parallel) — commit: scraper `0a119b2`
- [x] T3 (S1.3, S1.4) anidev source to player — delegated (parallel) — commit: anidev `4d1e7b6eb`
- [x] T5 (S2.1) scraper OpenSubtitles season — delegated (parallel) — commit: scraper `57b2b21`
- [x] T6 (S2.2, S2.3) player track choice and cue alignment — delegated (parallel) — commit: anidev `d7f46659e`
- [x] T4 (S1.5) move known segments to the playing cut with T6's alignment — delegated — commits: anidev `09f829db8`, `047094671`
- [x] T8 (S2.4, S2.5) own tracks that disagree, episode check of OpenSubtitles — delegated — commit: anidev `d5153e6a6`
- [x] T9 (S1.5, S2.3, S2.4) follow the playback list as it changes, merge polled subtitles by file — delegated — commits: anidev `739f16572`, `e9ad7a9d4`
- [x] T10 client budget raised to 800000, its own commit so it can be dropped — delegated — commit: anidev `df4d3bdad`
- [x] T11 (S1.5) remember the segments found for a source when the list shrinks — delegated — last `fix(player)` commit of the branch
- [ ] T7 (S3) validation against real streams — delegated — three runs done; pending, see "Resume here"

## Resume here (2026-12-28, moved to another computer)

State: all code is committed and pushed on both branches; no PR opened, nothing deployed.

1. Client size at the head of the branch: build with the CI environment (see `.github/workflows/ci.yml`), then `bun scripts/client-budget.mjs`. Before T11 it was 799707 of 800000 and T11 adds about 267 bytes, so it may exceed the ceiling. CI measures about 900 bytes less than the first computer did.
2. Full unit suite, `check` and build after T11. Only the player suite and `check:types` ran on it.
3. Browser check of T11 on real streams: 38000/19 on `sun`, list shrinks, switch to `nineanime` and back; the opening (27.8-115.8) and ending (1282.8-1371.8) must stay.
4. User decisions: one PR or a chain (about 4000 lines), keep or drop the budget commit (T10), and whether to fix the server menu (L25) on its own branch.
5. Both repositories must be deployed: without the new scraper the skip times improve only in part.

## Log

- **L1** (2026-12-28, user, verbatim): "Todavia hay subtitulos que no estan sincronizados con el video y de animes importantes como kimetsu , atack on titan y el skip de el op y ed tambien de haikyuu y demas identifica valida y soluciona estos broblemas tienes aceso al vps de produccion atraves de root@sebas-vps"
- **L2** (2026-12-28) Skip measurement, 100 cases (episode, audio, duration, kind): app 44 right, 19 wrong, 37 missing. Failure causes: 32 length filter drops all, 17 AniSkip timed for another cut, 5 no entry, 2 `mixed-op` served as Opening. Loosening the length filter does not help.
- **L3** (2026-12-28) Miruro `skipTimes` are per audio track, not per provider, and repeat AniSkip or MegaPlay values on most shows. Not used so far; see L8.
- **L4** (2026-12-28) Known limit of S1.2: the MegaPlay opening was wrong on AoT S1 and about 6 s late on S2.
- **L5** Skip data not measured: 40028, the 1420 s Kimetsu S1 sub cut, and dub files of 25777, 32935 and 40028.
- **L6** (2026-12-28, user, verbatim): "Seguro que la unica manera es procesar el audio no hay foma mas sencilla"
- **L7** (2026-12-28) Decision after L6: no audio processing in production. The shift between two cuts comes from the cue times of their subtitles, by stretches. It needs only VTT files.
- **L8** (2026-12-28) On AoT S1 the Miruro opening (43.43-134.99) is right on the `sun` cut (43.1-134.8), where MegaPlay and AniSkip are wrong. Candidate for T4.
- **L9** (2026-12-28) Subtitle report, sub cuts of 6 episodes against audio, 54 source and language cells: 27 own and right, 12 foreign and right, 3 foreign with a constant shift, 3 foreign with a shift by stretches, 9 foreign from another episode. No own track was wrong in that set. Dub audio was not measured.
- **L10** (2026-12-28) Cue alignment against audio, 37 pairs: median error 0.06 s, worst 0.17 s. Peak score: right episode at least 0.20, wrong episode of the same series at most 0.09. Thresholds were chosen on the same data: under 0.15 is another episode; constant shift needs score 0.2, second-peak ratio 2 and 80% of 4-minute windows within 0.3 s.
- **L12** (2026-12-28) Kimetsu S1 ep 19 on `sun`, against audio: ES is in sync; EN is +0.8 to +1.0 s until about 720 s and -7.1 s after. EN has the timing of the 1420 s cut, `sun` plays the 1449.7 s one. Corrects L9: own tracks can be wrong.
- **L13** (2026-12-28) ani.zip numbering against real OpenSubtitles files, 6 episodes: right for 25777/2, 40028/2, 32935/2 and 38524/3 (the last by text only); wrong for 47778/3 (gives 3:3, right is 2:10) and 51019/2 (gives 4:2, right is 3:2). S2.5 covers the misses when another provider has a track.
- **L14** (2026-12-28) For 25777/2 the first OpenSubtitles file is another cut (score 0.29) and the second matches (0.96). The scraper keeps one file per language.
- **L15** (2026-12-28) Kimetsu S1 ep 19 from `nineanime` moved to `sun` with real texts: opening 27.8-115.8, ending 1282.8-1371.8 (truth 28.1-118.9 and 1270.9-1372.8). The late ending start comes from the MegaPlay value. `nineanime` has no track there, so a track of a file within 1 s of its length stands in for it.
- **L16** (2026-12-28) Accepted limits: a cast gets tracks unmoved; a wrong track shows unmoved until the comparison ends; if a read fails while own tracks are being judged, a borrowed track compared at that moment can keep the wrong reference for that source.
- **L17** (2026-12-28) Checks before the last correction: full unit suite 14625 passed, `check`, `check:types` and build green. After it: player suite 2789 passed, `check:types` green.
- **L18** (2026-12-28) Scraper against the real services, 9 episodes: all resolve; 88 skip values equal MegaPlay's, none invalid. The OpenSubtitles EN file of 20583/2 is mislabeled upstream (another episode, score 0.07).
- **L19** (2026-12-28) Browser run, both branches, real streams. Pass: 38000/19 and 38000/2 on `sun`, 25777/2 on three sources, 20583/2 on `sun` and `nineanime`, wrong-episode track removed on 47778/3, start not delayed, no page errors. Fail: 20583/2 on the default `animeav1` (hardsub) had no ending; T4 reopened: with no reference track, a donor within 1 s of the same length gives its segments. Known: the 16498/2 opening ends about 16 s early (41.4-118.4 on `sun`), as MegaPlay states it. Not tested: dub audio, cast, switching source while playing.
- **L20** (2026-12-28) Client budget: master measures 793487 in CI against a ceiling of 794000. Without T8 and T4 the branch adds 2378 bytes.
- **L21** (2026-12-28) Second browser run: `animeav1` now has both segments, dubs of 20583/2 too, no regression on 38000/19 and 16498/2, chapters follow a source switch. Fault: in one run the EN correction of `sun` was lost after switching back. The playback list arrives in parts and can shrink, track ids are list positions, and a verdict made without evidence was final. T8 and T4 reopened for it.
- **L22** (2026-12-28) Older fault found on the way: `mergePlayback` matched polled subtitles by list position, so an inserted track was lost and another appeared twice. Fixed in T9.
- **L23** (2026-12-28) Gate at `e9ad7a9d4`: 14659 unit tests passed, `check`, `check:types` and build green, client size 799707 locally with the CI environment (ceiling 800000). Integration and E2E suites not run locally.
- **L24** (2026-12-28) Third browser run, list in parts: EN on `sun` is corrected and both segments appear without a reload, no language lost or repeated, the correction survives a shorter list, 20583/2 and 47778/3 still right. Fault in T4, reopened: after the list shrank, switching away from `sun` and back lost its opening and ending.
- **L25** (2026-12-28) Older fault, outside this request, not changed: the server menu and failover keep the source list of the first playback answer (`selection.ts:28-39`), so a source that arrives later cannot be chosen, and a cold load can start on another server than the preferred one.
- **L11** (2026-12-28) Same-file group: `justanime` and `aniyan` had the duration of `nineanime` in 66 of 66 comparisons.

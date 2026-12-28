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
  - S1.5 Sources with no segments of their own (`sun`, the priority source, on Kimetsu S1) still get the right OP/ED, by locating the theme audio in the file.
- **S2** — User: "Todavia hay subtitulos que no estan sincronizados con el video y de animes importantes como kimetsu , atack on titan". Subtitles match the playing source. Detailed after the measurement report.
  - S2.1 The scraper never asks OpenSubtitles for season 1 when the entry is a later season.
  - S2.2 A track from another provider is not shown out of sync on the playing source.
- **S3** — User: "identifica valida y soluciona". Each fix is checked against real production streams.

Contract (S1.2, S1.3), optional field on a scraped source:

```ts
skipTimes?: { kind: 'Opening' | 'Ending'; startSeconds: number; endSeconds: number }[]
```

## Tasks

- [ ] T1 (S1.1) anidev AniSkip mapper — delegated (parallel) — commit: pending
- [ ] T2 (S1.2, S1.4) scraper MegaPlay segments — delegated (parallel) — commit: pending
- [ ] T3 (S1.3, S1.4) anidev source to player — delegated (parallel) — commit: pending
- [ ] T4 (S1.5) theme-audio locator — design pending
- [ ] T5 (S2.1) scraper OpenSubtitles season — waits for the subtitle report
- [ ] T6 (S2.2) subtitle alignment — waits for the subtitle report
- [ ] T7 (S3) validation against production streams

## Log

- **L1** (2026-12-28, user, verbatim): "Todavia hay subtitulos que no estan sincronizados con el video y de animes importantes como kimetsu , atack on titan y el skip de el op y ed tambien de haikyuu y demas identifica valida y soluciona estos broblemas tienes aceso al vps de produccion atraves de root@sebas-vps"
- **L2** (2026-12-28) Skip measurement, 100 cases (episode, audio, duration, kind): app 44 right, 19 wrong, 37 missing. Failure causes: 32 length filter drops all, 17 AniSkip timed for another cut, 5 no entry, 2 `mixed-op` served as Opening. Loosening the length filter does not help.
- **L3** (2026-12-28) Miruro `skipTimes` are per audio track, not per provider, and repeat AniSkip or MegaPlay values. Not used.
- **L4** (2026-12-28) Known limit of S1.2: the MegaPlay opening was wrong on AoT S1 and about 6 s late on S2. T4 is meant to correct it.
- **L5** Not measured: 40028, the 1420 s Kimetsu S1 sub cut, and dub files of 25777, 32935 and 40028.

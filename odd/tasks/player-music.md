# Player — music player

Music phase of the player overhaul: the music player matched to the "Music
Player Mockups" figures, then its bugs. Branch `feat/player-music`, cut from
`feat/player-controls`. Nothing is pushed until the user tests it.

## Specs

- **S1** — "ahora atacaremos el reproductor de musica primero que se paresca al del mockup" — the music player follows the "Music Player Mockups" figures (gap list in the Log).
- **S2** — "y luego a atacar bugs que es el que mas tiene" — music bugs found while testing are fixed one by one, each with a test.
- **S4** — "has que animetheme las fuentes de audio sean on demand lo demas actistas y relacion con el anime si continua normal, borra las filas de medios" — AnimeThemes audio/video files are always resolved on demand (never read from `music_resolution`); artists and the anime relation stay stored; the `music_resolution` rows are deleted (local DB, backup in `backups/`). A track is playable when it has a theme version. Superseded on 2026-12-30 (see Log): stored rows are read first again.
- **S5** — The reference is the artifact "Reproductor — aside de ajustes" (https://claude.ai/artifact/AZS4MqHs3ZzsaQtbBXd3qc), figures MusicAudio (FIG. 03 "Página de tema musical · solo audio") and MusicVideo — the user: "como que no tu mismo lo hiciste https://claude.ai/artifact/AZS4MqHs3ZzsaQtbBXd3qc". Audio keeps the 16:9 frame: blurred cover (blur 18, saturate .8) under a 70% surface veil, the 280 px cover with the title (Kode Mono 18 uppercase) and "artist · anime" on the left, the lyrics column ("Letra" label) on the right; no lyrics: mic 48, "Aún no tenemos la letra de «Idol».", dashed Retry.
- **S6** — Bar per MusicAudio: hero, times, timeline (buffer bar, brand-300 fill), Previous (disabled when first), Next, Volume │ Lyrics, Queue with a count badge, Gear, (Cast, L3 of player-controls), Fullscreen. Meta line: left "YOASOBI — Idol", right "OP · [Oshi no Ko] / Siguiente · Ziyoou-vachi — Mephisto".
- **S7** — "quita toda esta porqueria deja letras limpias y la configuracion del ideoma en el aside" — nothing over the lyrics (no language toggles, sync chip, word-sync toggle, style button, offset or banners); a Lyrics level in the aside holds languages, word-by-word and offset, plus a Lyrics style level.
- **S8** — "mas calidad a la imagen porfa" — the docked cover is asked at 640 px.
- **S9** — Bugs: "la letra no se puede scrolear le pasa el scroll a padren sin que este en el tope"; "click adentro en modo video no reproduce".
- **S3** — Bug: a track whose sources are only resolved on demand (none stored) shows "Couldn't play": `GET /media/music/5279/audio` → 404 while `GET /api/music/5279/sources` returns an animethemes source.

## Tasks

| ID  | Specs | Task                                                                    | Route  | Commit   |
| --- | ----- | ----------------------------------------------------------------------- | ------ | -------- |
| T1  | S3    | `/media/music/:id/audio\|video` falls back to on-demand sources         | inline | 9d0ae507 |
| T1b | S4    | Sources always on demand (cached), playable = has version, rows deleted | inline |          |
| T2  | S1    | Gap list mockup vs code                                                 | inline | (Log L4) |
| T3  | S1    | Match the layout to the figures (tasks added from T2)                   | inline |          |
| T4  | S2    | Music bugs (one line each as found)                                     | inline |          |
| T5  | —     | Gate + browser check at 1440 and 390                                    | inline |          |

## Log

- **L1** (2026-12-14): "bueno ahora atacaremos el reproductor de musica primero que se paresca al del mockup y luego a atacar bugs que es el que mas tiene".
- **L2** (2026-12-14): first test of `/music/5279` (Guren no Yumiya): "Couldn't play". The local DB has version 6043 with no `music_resolution` rows; `/api/music/:id/sources` resolves the source through the scraper but does not store it, and the `/media` proxy only reads stored rows (S3).
- **L3** (2026-12-14): the user chose "Mockup box" for audio mode and "Icons + aside" for the controls (S5, S6). The mockup's two-row ticket bar and top strip title are not adopted.
- **L4** (2026-12-14): gap list (31 items) from the "Music Player Mockups" artifact: audio box without frame, icon order (audio: Prev, Next, karaoke fullscreen; video: Prev, Next, Volume │ PiP, Queue, Fullscreen), meta line text, timeline buffer and sections, lyrics tools row, lyric line sizes (20 / 38 / 24 px), pending/unsynced/empty lyric states, video head and next-up ticket, fullscreen title block, offset popover, crossfade view, sleep and A–B chips, night mode, add to playlist, queue next-up card and save as playlist, preview in the dock, unavailable veil and skip toast, phone layouts, crumb and 340 px queue column.
- **L5** (2026-12-14): S4. `music_resolution` held 19 822 rows for 13 946 tracks; 14 085 tracks have a version, so "playable = has version" keeps the lists about the same. Backup `backups/music_resolution-2026-12-14.sql`, then all rows deleted from the local DB. Resolves are cached a day (`music-src:<id>`); a cached range request answers in ~0.9 s. The scraper (separate repo) must stop writing `music_resolution` on its next catalog sync, or the rows come back unused. Integration specs updated (unplayable = no version) but not run.
- **L6** (2026-12-14): the gap list in L4 came from the older "Music Player Mockups" artifact; the user pointed to the one the player work follows ("Reproductor — aside de ajustes"). S5 and S6 rewritten from its MusicAudio figure; commits 1f6bb6bc (audio box without frame) and 26adfc7a (meta line text) reverted by 5699dc20 and ae3487b2, since that figure keeps the 16:9 frame and the old meta line.
- **L7** (2026-12-14): 869dbbc2 (lyric view as MusicAudio, S7, S8), b72c7738 (the fixed layer no longer forwards a wheel the lyrics can still take), 40ecb1ff (click surface over a music video). The lyric fit toggle ("Fit to this version") left with the toolbar and has no home yet. The user asked for another agent to evaluate HLS for music video ("la carga del video es demasiado lento").
- **L-2026-12-30**: production music answered 404: AnimeThemes changed its API and resolving on demand returned nothing. The user asked to go back to the way that did not fail and approved reading stored `music_resolution` URLs first, resolving through the scraper only when a track has none. Supersedes the "never read from `music_resolution`" part of S4.

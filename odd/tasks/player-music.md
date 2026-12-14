# Player — music player

Music phase of the player overhaul: the music player matched to the "Music
Player Mockups" figures, then its bugs. Branch `feat/player-music`, cut from
`feat/player-controls`. Nothing is pushed until the user tests it.

## Specs

- **S1** — "ahora atacaremos el reproductor de musica primero que se paresca al del mockup" — the music player follows the "Music Player Mockups" figures (gap list in the Log).
- **S2** — "y luego a atacar bugs que es el que mas tiene" — music bugs found while testing are fixed one by one, each with a test.
- **S3** — Bug: a track whose sources are only resolved on demand (none stored) shows "Couldn't play": `GET /media/music/5279/audio` → 404 while `GET /api/music/5279/sources` returns an animethemes source.

## Tasks

| ID  | Specs | Task                                                                   | Route  | Commit |
| --- | ----- | ---------------------------------------------------------------------- | ------ | ------ |
| T1  | S3    | `/media/music/:id/audio\|video` falls back to on-demand sources         | inline |        |
| T2  | S1    | Gap list mockup vs code                                                 | inline |        |
| T3  | S1    | Match the layout to the figures (tasks added from T2)                   | inline |        |
| T4  | S2    | Music bugs (one line each as found)                                     | inline |        |
| T5  | —     | Gate + browser check at 1440 and 390                                    | inline |        |

## Log

- **L1** (2026-12-14): "bueno ahora atacaremos el reproductor de musica primero que se paresca al del mockup y luego a atacar bugs que es el que mas tiene".
- **L2** (2026-12-14): first test of `/music/5279` (Guren no Yumiya): "Couldn't play". The local DB has version 6043 with no `music_resolution` rows; `/api/music/:id/sources` resolves the source through the scraper but does not store it, and the `/media` proxy only reads stored rows (S3).

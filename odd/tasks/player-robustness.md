# Player robustness

Every player used by hand in a real browser, badly on purpose: double clicks,
bursts, drags out of the window, servers down, every size and every option.
Findings first, then the fixes.

## Specs

- S1. "quiero que cases bugs en todos los reproductores, utilizlos con comportamientos extrabagantes doble clciks ccambios a la ves osea todo para que la interfaz sea robusta"
- S2. "scrolea en todas las sona comprimelo en todos lo tamaños activa todas las opciones , verifica todos los reproductores trata de conseguir comportamientos no deciados"
- S3. "anota todos los hayasgos y corrigelos despues"
- S4. "provastes la reproducion de musica es la que mas me preocupa no cargan los video el crosfade no funciona y al pazar a la siguiente el video no carga"
- S5. "te dije que probaras todas las funciones de todos los reproductores, todas absolutamente todas"
- S6. "esto no me gusta la idea es que se mantenga el video, y hay que optimixar las fuentes para que sean lo mas rapido posibles"
- S7. "la musica no tiene cache de servidor mejor, no me gusta el gastarle tnto espacio a el usuario"
- S8. "mide tambie la velocidad de la api de anime thems y como responde a los video y trata en serio de optimizarlo para que canguen mas rapido"
- S9. "pa que ese volumen te dig qe solo quiero usar cloufare no un servicio de cache propio"
- S10. "estos botones de anterior y siguiente no siguen la info de la fila, muestra otras canciones o episodios que no son los de la lista"

## Findings

| #   | Player                | What happens                                                                                                                                      | How to see it                                            |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| F1  | Episode               | The only server of your language is down and the episode dies on "Couldn't play", with 13 healthy servers left; the menu offers no other language | Spanish subtitles, server answering 503                  |
| F2  | Episode               | Play does nothing after "Couldn't play"; only the small Retry works                                                                               | Same                                                     |
| F3  | Episode               | `skip-times?duration=NaN` answers 400                                                                                                             | Open an episode whose first server fails                 |
| F4  | Queue                 | Removed episodes come back at once; "Clear" clears nothing                                                                                        | Remove the next episode                                  |
| F5  | Queue                 | Opening another episode shuffles the queue: 2, 102, 3, 103, 4, 104                                                                                | Open episodes 1, 2, 3 and 4                              |
| F6  | Page                  | The "Create an account" notice appears when playback starts and pushes the player 88 px down: the next click misses                               | First play without an account                            |
| F7  | Episode, manga, music | Keys do nothing until you click inside the player; arrows do not turn pages after using the bar                                                   | Open a chapter and press an arrow                        |
| F8  | Mini player           | Double click does not change its size                                                                                                             | Double click on the picture                              |
| F9  | Mini player           | Dragging it always throws it back to the same corner                                                                                              | Drag it to the left                                      |
| F10 | Mini player           | The time breaks in two lines at the smallest size                                                                                                 | Shrink it                                                |
| F11 | Bars                  | The progress line has no width around 1024 px                                                                                                     | Music, manga, episode at 1024                            |
| F12 | Episode page          | The title sits on top of Previous / Next at 1024 px                                                                                               | 1024 x 768                                               |
| F13 | Header                | It is wider than the screen at 820 px: the avatar is cut                                                                                          | 820 x 1180                                               |
| F14 | Party                 | "In sync" while it loads, 6 s behind                                                                                                              | The host jumps several times                             |
| F15 | Episode               | The next-episode countdown reaches 1 and starts again at 5                                                                                        | Let an episode end                                       |
| F16 | Settings              | "Playback" is wider than its panel: it slides sideways and cuts its texts                                                                         | Settings, Playback, pick a corner of the mini player     |
| F17 | Party                 | "In sync" while this device is stopped and the room plays on                                                                                      | Reload as a guest                                        |
| F18 | Party                 | The "Opening, skip to" notice covers the title of "The room is playing"                                                                           | Same, at 375 px                                          |
| F19 | Header                | The week touches "Active" at 1024 px                                                                                                              | 1024 px                                                  |
| F20 | Episode, music        | A video piece that stops half-way is waited for up to 120 s: "Loading" without end                                                                | Seen once in a room, on both devices, at the same second |
| F21 | Music                 | A video slower than its playback stops and moves a few tenths for minutes, and never gives up                                                     | Music video, source at 300 KB/s                          |
| F22 | Music                 | Next (or the end) before the next song is ready throws away what was already downloaded                                                           | Next in the last 20 s                                    |
| F23 | Manga                 | Languages show as bare codes: CA, AR, EL                                                                                                          | Settings, Language                                       |
| F24 | Music                 | The menu and the bar say 1080 while the server sends 720, and no version is marked                                                                | Song 11900, video, Settings                              |
| F25 | Mini player           | Held by its six dots and moved fast, it stays put and the page text gets selected (came with the fix of F8)                                       | Fast drag from the dots                                  |

## Tasks

- T1 (S3, F1-F3): episode, other language when a server is down, Play retries, no NaN.
- T2 (S3, F4, F5): queue, removals stay and the order is kept.
- T3 (S3, F7-F13, F15, F16, F19, F23): keys, mini player, bars, header, settings.
- T4 (S3, F14, F17, F18): party, true state of this device.
- T5 (S3, F6): account notice removed.
- T6 (S4, F20-F22, F24): music video, dead bodies, what the menu says.
- T8 (S6, F21): a slow video is waited for, never swapped for its audio; music files are downloaded once and served from disk.
- T12 (S10): the cards under the player, the episode bar and its shortcuts follow the queue (`utils/queue-neighbours`); the next card announces what will play.
- T11 (S9): the disk store is removed; Cloudflare alone keeps music (`/full`), as it does for mp4 episodes.
- T9 (S7): browsers do not store music.
- T10 (S8): the end of a file comes with its beginning; the next song and the video get ready ahead; unheard downloads wait.
- T7 (S3, F25): fast drag of the mini player.

## Checklist (2026-12-24, Chromium, dev server, source at 0.2-0.4 MB/s)

| Player     | Function                                                                          | Result                                                     |
| ---------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Music      | Play, pause, seek, mute, Next, Previous, 6 and 9 fast clicks                      | ok                                                         |
| Music      | Audio to video, 9 fast switches                                                   | ok                                                         |
| Music      | Video on a slow source                                                            | stays on video and waits (S6); from disk, no stops         |
| Music      | Next song with video, by Next and by itself                                       | ok                                                         |
| Music      | Crossfade 6 and 8 s, audio to audio; audio to video                               | ok                                                         |
| Music      | Crossfade with two videos playing at once                                         | not seen: the source is too slow for the first one to last |
| Music      | Pause and mute in the middle of a crossfade                                       | ok                                                         |
| Music      | View as, lyrics on/off, word by word, offset, lyrics style, sound, sleep timer    | ok                                                         |
| Music      | Fullscreen with lyrics, queue and settings inside it, at 1280 and 375             | ok                                                         |
| Music      | Versions and resolutions, keeping the second                                      | ok (F24)                                                   |
| Music      | Song without video                                                                | ok, says so and stays on audio                             |
| Music      | Shuffle, repeat all, repeat one at the end of the song                            | ok                                                         |
| Music      | Save as playlist                                                                  | not tried: needs an account                                |
| Episode    | Space, J, L, arrows, M, 0-9, <, >, F, click, double click, 10 spaces              | ok                                                         |
| Episode    | 3 audios and 8 subtitles, one by one, keeping the second                          | ok                                                         |
| Episode    | Every server down, then Play                                                      | error in 13 s, plays again (F1, F2)                        |
| Episode    | Quality, speed, image, playback, shortcuts, PiP                                   | ok                                                         |
| Episode    | Wild drag of the bar, 16 jumps, jump to the end, next by itself                   | ok                                                         |
| Manga      | Next, Previous, arrows, thumbnails, zoom, tap zones, fullscreen, modes, direction | ok                                                         |
| Manga      | Language missing in a chapter                                                     | ok, it says so                                             |
| Trailer    | Play, pause, mute, settings                                                       | ok                                                         |
| Mini manga | Drag, pages, open the reader, close                                               | ok (F25)                                                   |
| Mini       | Double click changes the size                                                     | ok                                                         |
| Mini       | Drag to 4 corners and out of the window, resize, queue, expand, close, 375 px     | ok                                                         |
| Queue      | Drag out, Escape, remove 4, open 3 episodes                                       | ok                                                         |
| Party      | Fast pauses, 5 jumps twice, chat, reload, sizes, other content                    | ok, under 0.1 s apart once loaded                          |
| All        | Casting to a TV                                                                   | not tried: no device                                       |

## Log

- L11 (2026-12-24) user: S10. The cards came from the catalog (songs of the same anime). Decision: Previous is the last item played, as in the queue column; an episode or chapter with nothing queued on a side goes on with its series; a song with nothing around it keeps the songs of its anime.
- L10 (2026-12-24) user: S9. Evidence in production: a request for bytes 30000000-30000099 of a video got bytes 0-8388607 (`cf-cache-status: BYPASS`): Cloudflare drops `Range` on the cached `/media/*` rule, so jumps and the index at the end came wrong. Needs the bypass rule described in AGENTS.md. Timings of L8/L9 taken from the disk store no longer apply.
- L12 (2026-12-24) production check after the deploy of #321: Cloudflare kept `/full` (HIT) but answered `200` with all 32 MB to a request for 100 bytes. Bun 1.5 drops `Content-Length` from every streamed body (measured with six kinds of stream), and Cloudflare cannot cut ranges without it. The file is now read into memory (80 MB, two at once) and sent with its length, under `/file`; a copy is used only after it answered `206`. The local stand-in for Cloudflare added the length itself, which hid this.
- L9 (2026-12-24) evidence: AnimeThemes REST answered 503 to 3 of 3; GraphQL 200 in 0.5-1.1 s to curl and 403 to a script (not worked around). Video host: first byte 0.9-1.3 s, 1.5-4.3 Mbit/s on this line. The WebM index is at the end of the file, so one start took 3 upstream requests in a row plus the pace wait (8.2-9 s to the first frame); now 2 at once. Next with video: 3.2 s when only the audio was got ready, 0.19 s with the video. The line was shared with other playback, so first-start times vary.
- L8 (2026-12-24) evidence, first 8 MiB of 5 videos: production gives 13-20 Mbit/s after 1.5-2.8 s of wait per request; this development line gives 1.7 Mbit/s with one connection or with three (an earlier 8.6 with three was not repeatable). The host answers 503 to all but one request every 4-5 s after a few. From disk: starts at once, jumps in 0.2 s, no stops. First play on the slow line still stops: 35 s in 74.
- L7 (2026-12-24) user: S6. It replaces the fall to audio of F21.
- L6 (2026-12-24) decision to confirm, on F7: with nothing focused on a player page, the shortcuts now reach the player (Space no longer scrolls there). The E2E spec that asked for the opposite was changed; focus on any other control still keeps its keys.
- L5 (2026-12-24) evidence: the test Chromium (159) closed its tab four times with 0xC0000005, an internal fault of the browser and not lack of memory, in sessions of about a minute with the manga mini player on the search page. Same steps in 40 s, and the page left alone for 80 s, never did. No other browser was at hand to compare.
- L4 (2026-12-24) evidence: the music videos are 1080p (3-5 Mbit/s) and their host gives 1.2-3.2 Mbit/s here, so they cannot play without stops on this connection; the player now goes on with the audio. Pausing while switching to video stays, as decided on 2026-12-20.
- L3 (2026-12-24) user: S4 and S5.
- L2 (2026-12-24) user, on F6: "quita ese aviso no autorice colocarlo". The "Create an account so you don't lose your data" notice is removed from every page, with its component, script and test.
- L1 (2026-12-24) user: "quiro probar en el navegador nada de pruebas de codigo que pueden estar falciadas, quiero que cases bugs en todos los reproductores, utilizlos con comportamientos extrabagantes doble clciks ccambios a la ves osea todo para que la interfaz sea robusta, scrolea en todas las sona comprimelo en todos lo tamaños activa todas las opciones , verifica todos los reproductores trata de conseguir comportamientos no deciados anota todos los hayasgos y corrigelos despues"

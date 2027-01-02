# Custom Cast receiver + TV mode

Two deliverables: a custom Google Cast receiver whose UI and subtitles are driven from the casting device, and a TV-optimized section of the web that a TV remote can navigate.
Branch: claude/kind-volta-tqqhaz. Delivery: Part A implemented; Part B in progress. Runner: bun test (`vitest` imports) + Playwright.

## Specs

- S1: "hacer un custom cast resiver para anidev [...] a diferencia de los nativos el custom debe permitir personalizar la ui, los subtitulos y activar los filtros de mejora de imagen todo controlado desde el teléfono o dispositivos que transmite"
- S2: "hacer una versión optimizada para tv, que se pueda navegar correctamente con control de tv adaptada"
- S3: "has el plan de el custom receiver de Chromecast, la versión web optimizada para tv y control ya nada más"
- S4: withdrawn by the user on 2026-12-31 (L24): "no vale la pena siento que la mejora nativa del tv es mejor descato filtros". No image filters on any Cast route; S1 keeps only its UI and subtitle parts.
- S5: the receiver looks and behaves as the approved mockups (L7). Splash "Ready to cast" / "Pick an episode on your phone or computer and press Cast.", with the device name, the time and a rotating banner of six anime with its indicator and a cast pixel-art illustration. Loading shows the series art, "Up now · Episode N", score, year, duration, genres and the chips of audio, subtitles, quality and skip taken "From your preferences". Watching; info bar over the bottom that hides after 5 s; paused with the information centred and the bar at the bottom; seeking; buffering; "Skip opening" ticket with the time left; up-next card ("Next · Ep. 8", "Play now · 8 s", "Cancel"); error "This source did not load". Real artwork and real app components, app palette and fonts.
- S6: "tambien el color de acento y las preferencias [...] se le pueden pasar directamente sin que el usuario las cambie": on connect the sender sends theme and accent, audio and subtitle language, subtitle style, quality, skip opening/ending and next episode. Volume is not sent. What is changed under "TV screen" (accent, info, clock, progress bar, cards) applies to the TV only; the rest is saved to the preferences.
- S7: the TV has no menus. Remote: OK or play/pause toggles, left/right ±10 s, up shows the info, down hides it, OK on the ticket skips, OK on the card plays next, Back closes the top layer. Without the phone the video goes on. With two senders the last change wins and both receive `state`.
- S8 (L30): "en el sing hay que poder autentica por qr o codigo, solo veo busqueda de anime pero esta ignorando las de anime musica y mangas": sign a TV in with a QR or a short code approved on the phone; search, home and pages for manga and music, usable with the remote.
- S10 (L33): the same sections and calls as the site, adapted to the remote.
- S9 (L32): the functions of the site that a TV lacked, as they are or trimmed for a remote.

Out of scope (S3, "ya nada más"): install button / PWA manifest, native Android TV app, Samsung / LG / Roku / Fire TV SDKs, AirPlay changes, hand-off to external apps.

- S11 (L34): "falta el reciver de musica y el de manga no tiene lo metadatos y lo los manda de forma correcta"; "solo que falta la pagina cuando termino el maga para pasar al siguiente y cuando no hay fuente o ideoma". The receiver draws the song playing (cover, synced lyrics when switched on, video with its bar, next song) and the chapter being read (opening, page, bar, two pages when switched on, end with the next chapter or without one, no source), as on the mockup board "TV states: music and manga" (M1 to M4, G1 to G7), approved with "Apruebo todo". Remote: on a song OK toggles, left/right ±10 s, up previous, down next; on a chapter left/right turn pages in the reading direction and OK shows the bar.

- S12 (L35): "un error cambio de idioma del audio y sale como si cambiara de resolucion, y no sale la pestaña de cargando denuevo y sigue reproduciendo aunque demore bastante en actualizarse". While the sender opens another source the TV pauses on the loading screen; a change of audio is announced as audio only.

- S13 (L36): "aveces falla aveces no, aumenta la reciliencia del cambio de servidor" (casting and local playback). A source still sending data is waited for up to 45 s; the only server of a language is asked twice after a silence; the TV load is tried twice.

- S14 (L37): "hay un bug en las letras cuando las activo se activan es en el pc no el el tv". One lyrics switch, the player's; the TV asks for the lines of the playing version.

- S15 (L38): "la portada de la cancion cuando esta en video se recarga y parpadea y tambien me paso algo raro de la nada se me subio todo el volumen a 100". The TV keeps its own volume; only a volume the viewer changes is sent. A picture is written once per draw.

- S16 (L39): "al terminar un capitulo de manga siempre sale leer siguiente episodio aunque lo que venga despues sea otro tipo de media". The end card offers what the queue plays next, on the page and on the TV.

- S17 (L40): "se acaba el contenido y no pasa al siguiente en cualquier convinacion de atual y siguiente, tanto en el chrome cast como en el reproductor normal". What is queued plays when an item ends.

- S18 (L41): "el up net del reproductor de anime tampoco tiene en cuenta el contenido que viene despues siempre muestra el capitulo siguiente". What the viewer queues goes before the automatic items.

- S19 (L42): "quiero cambiar los encolamientos automaticos que no sean en la misma fila si no en otra fila aparte que donde si no hay mas nada en cola respeta la cronologia del anime o manga".

## Tasks

### Part A — custom Cast receiver (S1)

- A0 (user): register in the Google Cast SDK Developer Console (one-time fee), create a Custom Receiver pointing at the production receiver URL, register a test Cast device by serial. Blocks A1 and every on-device check. A Roku TV cannot serve as the test device.
- A1 (spike, on device): done (L9 to L23). Signed `/api/stream` HLS plays cross-origin through the proxy's open CORS; custom messages round trip; the page is 1280x720 at DPR 2; a page cannot read the pixels of a playing video (L17).
- A2 (S1, S6, S7): `@player/cast/protocol` — versioned zod messages on `urn:x-cast:app.anidev.player`: sender → receiver `ui`, `subtitle-style` (full `SubtitleStyle`), `episode` (display facts and artwork); receiver → sender `state`. Pure encode/decode and reducers, tests first.
- A3 (S1): receiver page `src/pages/cast/receiver.astro`: CAF bootstrap, `PlayerManager` kept as the playback engine so the existing media commands keep working, its own CSP, `noindex`, no site shell.
- A4 (S5, S7): receiver UI with the design tokens: every state of S5, the remote keys of S7, each element switchable by `ui`.
- A5 (S1, S6): subtitles drawn by our overlay from the WebVTT tracks with the full style; CAF's own text rendering off.
- A6: removed with S4.
- A7 (S6, S7): sender — app id from `PUBLIC_CAST_APP_ID` (unset keeps `DEFAULT_RECEIVER_APP_ID` and today's behavior); namespace channel in `google-session.ts`; `CastControl` gains `setUi`, `setSubtitleStyle`, `setEpisode` and the received state; `followSettings` forwards the preferences of S6.
- A8 (S1, S6): casting panel in the player (the phone is the remote): "Audio and subtitles", "Subtitle style", "TV screen", and the mini bar while browsing.
- A9: update `docs/specs/player/cast.md`; showcase entries; verification gate; on-device check on the Kalley TV; (user) publish the receiver in the Cast console.

- A10 (S11): `track` and `chapter` messages, reader bridge (`cast/manga-tv`), receiver screens and remote keys, TV screen switches for lyrics and two pages. Not committed; not checked on the TV.

- A11 (S12): `switching` message, receiver hold, single audio notice. Not committed; not checked on the TV.

- A12 (S13): stall watch progress, retry in the failover runner and the Cast load. Not committed; not checked with a real slow source on the TV.

- A13 (S14): TV lyrics follow the player button; the "TV screen" lyrics switch is gone. Not committed; not checked on the TV.

- A14 (S15): volume follows the viewer only; one thumbnail write per draw. Not committed; not checked on the TV.

- A15 (S16): `utils/queued-next`, end card and TV end screen. Not committed; not checked on the TV.

- A16 (S17): `auto-advance` covers episodes and chapters; `services/end-claim` for the next card. Not committed.

- A17 (S18): `services/queue/enqueue`. Not committed.

- A18 (S19): automatic row (`isInAutoRow`, `UpcomingGroups`). Not committed.

### Part B — TV mode (S2)

- B0 (decision + survey): browser floor for TV. The site builds on Tailwind 4 (needs roughly Chrome 111+); record which TV browsers pass and whether `/tv` ships a compatible stylesheet for older ones. Needs the user's answer on Q2.
- B1: focus engine — pure spatial navigation (next focus from rectangles + direction, focus memory per container), key map (arrows, Enter, Back as `10009` / `461` / `Escape` / `Backspace`, media keys). Tests first. Pointer input keeps working beside it.
- B2: `/tv` layout: safe-area margins, 1080p type scale, visible focus ring, no hover-only affordances, no site shell; a dismissible suggestion to open `/tv` when the user agent looks like a TV (never a forced redirect).
- B3: TV home: rails (continue watching, season, trending) as horizontal lists with focus memory and windowed rendering.
- B4: TV search: input that opens the TV keyboard, results grid.
- B5: TV anime detail: play/resume, episode list.
- B6: TV player on the existing episode engine: left/right seek, Enter play/pause, up/down opens controls, Back closes the top layer; focusable settings (audio, subtitles, quality); skip segment and next episode.
- B7: performance pass for weak TV hardware (no heavy blur or large animations), keyboard-only Playwright specs for B3–B6.
- B8: `docs/specs/tv/spec.md`; showcase entries; verification gate.

Order: A2 → A3 → A4 → A5 → A7 → A8 → A9. B1–B2 do not depend on Part A; B3–B7 follow B2.

## Log

- L1 (2026-12-31): "Joven necesito que me ayudes a hacer un custom cast resiver para anidev que funcione para todos los tipos de cast ya sea Chromecast el de los tv Samsung, para Roku etc, a diferencia de los nativos el custom debe permitir personalizar la ui, los subtitulos y activar los filtros de mejora de imagen todo controlado desde el teléfono o dispositivos que transmite me puedes ayudar a investigar que se necesita parra hacer esta feature, como acceder a los sdk de cada resiver y como integrarlos correctamente, en cuáles es posible y cuales no, no solo los que mencioné sino en todas las marcas y sistemas de tv"
- L2: research outcome — a custom receiver is only practical on Google Cast from a web sender; Samsung, LG, Roku and Fire TV need a native sender plus a store app; AirPlay allows no custom receiver.
- L3: "quiero añadir otra cosa al plan, hacer una versión optimizada para tv, que se pueda navegar correctamente con control de tv adaptada y también un botón para instalar una web app"
- L4: "el APK para tv no me gusta tanto la idea de que sea un cascarón" — shell APK dropped; a native app was discussed and left out.
- L5: "No importa has el plan de el custom receiver de Chromecast, la versión web optimizada para tv y control ya nada más" — scope reduced to S1 + S2; install button, native app, pairing and other brands removed.
- L6 (assumptions, mine, pending the user): TV mode is a separate `/tv` section, anime only (home, search, detail, player); the receiver lives on the site origin; filters on the receiver are best-effort and decided by the A1 measurements (Google's guidance describes Cast devices as GPU-limited and the page plane as 720p on Chromecast, 1080p on Android TV).
- Q1 (answered): the test device is a Kalley Google TV (Chromecast built-in). Its results do not stand for older Chromecast dongles, which are weaker and draw the page at 720p.
- Q2 (open): does TV mode cover only anime, or also manga, music and news?
- Q3 (open): sign-in on TV — the normal form (typing with the remote) or leave accounts out of the first version?
- L7 (2026-12-31): the user approved the receiver mockups (private canvas https://claude.ai/artifact/5zrp73wfgs5mP5mXUHaiRK): "ya aprube estos mockups". They add behavior not yet in `## Specs` or `## Tasks`; write it there before the first source write.
- L8 (2026-12-31): S4 added. Not verified: no Google page read on this date documents a receiver canvas above 1080p or a way to request one (L6); decoded video does reach 4K on Chromecast with Google TV.
- L9 (2026-12-31): A1 spike page built on `feat/cast-receiver-spike` in `scripts/cast-spike/` (static, app untouched): `bun scripts/cast-spike/build.mjs`, preview `bun scripts/cast-spike/serve.mjs`. It reports page and GPU facts, times the app backends at 1080p and 2160p, shows a 4K stripe test (canvas and `<video>`), logs remote keys, echoes the custom namespace and times the filters on the playing video. Run on a PC browser only: stills measured, the playing-video path and everything Cast-specific are not verified. The TV needs it on an HTTPS URL (WebGPU needs a secure context); hosting is not decided. The CSP question stays open: a static page carries none.
- L10 (2026-12-31): A0 in progress. Cast developer account paid by the user; unpublished Custom Receiver "AniDev Spike" registered with application id `0187C3CD`, pointing at a temporary Cloudflare quick tunnel to the user's PC (the URL changes when the tunnel restarts). Test device not registered yet.
- L11 (2026-12-31): test device registered (the TV reports its serial with mixed case and `l`/`I` look alike; all four combinations are registered). First run on the user's Kalley Android TV (CrKey 1.56.500000, Chrome 140): page 1280x720 at DPR 2, screen 960x540, secure context, WebGPU with `shader-f16` (max texture 16384), WebGL2 (max texture 8192), no `navigator.ml`. Still 1920x1080 source, budget 41.7 ms; average ms at 1080p / 2160p output: WebGPU performance 356.8 / 906.9, medium 706.3 / 2175, high 904 / 2603.9, ultra 908.9 / 2975.5; WebGL2 performance 2450.3 / 2753.7, medium 2774.3 / failed, high failed at 1080p. Every measured case is at least 8.5 times over budget. The 4K stripe page shows; the close-up photo does not prove a 3840x2160 output. Not measured: the filters on the playing video, and the cost of the frame upload alone, so how much of the time is upload and how much is filtering is unknown.
- L12 (2026-12-31): the user asks whether the receiver really uses the TV GPU. The app's WebGPU backend copies each frame with `copyExternalImageToTexture`, video included. The spike now reports the GPU name, software fallback, the raw cost of copy and draw at 1080p (waiting per frame and queued), a no-copy external texture draw on video, and every preset on the playing video with WebGPU (the still bench no longer runs by itself). Checked on the PC only; the TV run is pending.
- L13 (2026-12-31): second TV run. The receiver uses the real GPU: Mali-G52 (`arm bifrost`), no software fallback. Raw cost, queued: copy 17.6 ms (still) / 9 ms (1024x436 video), draw 3.2 ms, copy and draw 19.4 / 9.7 ms, no-copy video draw 5.3 ms; so moving and drawing a 1080p frame fits the budget and the filter passes are what exceed it. WebGPU on the playing video, 1080p / 2160p: performance 236.2 / 742.1, medium 673.9 / 5030.3, high 989.5 / failed, ultra 931.3 / failed. The `performance` preset already runs FSR1, the light Anime4K line restore, deband and sharpen. Not measured: FSR1 or CAS alone at 1080p.
- L14 (2026-12-31): light filter calibration. The user asked for a single TV-only "ultra performance" mode and reported that FSR1 is over budget at every size. Third run (CAS only), queued ms on a 1280x720 still / 1024x436 video: no filter 1080p 16.1 / 15.5, 1440p 22 / 20.5, 2160p too slow / 38.4; CAS 1080p 29.3 / 27.9, 1440p 45.9 / 44.6, 2160p 93 / 93; CAS with deband 1080p 50.2 / 37.6, 1440p 65.2 / 54.1, 2160p 112.3 / too slow. Candidate TV mode: CAS alone at 1080p. Caveats: waiting per frame, as the app does today, CAS 1080p takes 44.4 / 52.8 ms (over budget), so the receiver must not wait for each frame; a 1080p source was not measured; the visible gain over the TV's own upscaler was not judged.
- L15 (2026-12-31): the user asks "quiero que lo compares con un anime real crea el custom resiver completo". Step 1 built in the spike: `scripts/cast-spike/compare.ts` shows a real anidev.app episode (1080p HLS, 23.974 fps, cross-origin through the proxy's open CORS) with split, original and CAS views, switched from `sender.html?src=<signed stream URL>` over the custom namespace; it draws without waiting for each frame and shows the drawn frame rate. Checked on the PC with a sample video; the TV verdict is pending. Step 2, the complete receiver (A2 to A9), is authorized and not started: write the approved mockup behavior into `## Specs` and `## Tasks` first.
- L16 (2026-12-31): the user wants to see every filter's gain too, knowing they are over budget. The comparison now offers CAS (live) and the four presets on a paused frame at up to 1080p, in split, original and filtered views. Checked on the PC with a sample video (CAS live, Ultra paused); the TV verdict is pending.
- L17 (2026-12-31): the filtered view shows black on the TV. A pixel probe run on the device (`scripts/cast-spike/pixels.ts`) reads mean brightness 0 from the playing video through a 2D canvas, `createImageBitmap`, the WebGPU backend and the WebGL2 backend, on the 1080p HLS episode at two positions and on a progressive MP4; a still picture through WebGPU reads 134. So this receiver does not give the page the pixels of a playing video, and no app filter can run on it, CAS included. This replaces the "candidate TV mode" of L14: the video timings of L13 and L14 were taken on black frames (their still-picture timings stand). Filtering stills works. Open routes: a receiver without filters, filtering on the casting PC by tab mirroring, or a native Android TV receiver (not measured). The user decides.
- L18 (2026-12-31): the user asks to see every filter's gain on the TV itself, with the same picture on both sides. The TV filtering a still took 1.6 s (Performance) and 4.4 s (Medium) at 4K and never finished High, so the PC now filters one real frame (`render.ts`, same shaders) and the TV only shows the results, original left and filter right, same cut and zoom. Preloading six whole 4K pictures hung the TV's Cast service; it now loads only the two cuts on screen (640x720 each). Checked on the PC; not yet run on the TV in this form.
- L19 (2026-12-31): the user drops filters on the TV (the gain on stills "is almost the same") and asks to evaluate filtering on the PC and sending the processed video. Measured on the user's PC (Intel Iris Xe, built-in browser, one 1080p still, four frames in flight; budget 41.7 ms at 23.974 fps), 1440p / 2160p: CAS 6.4 / 7.9 ms, Performance 12.9 / 18.0, Medium 25.3 / 25.4, High 41.0 / 40.2, Ultra 40.8 / 41.4. Video decode and encode were not part of it. Sending routes: Chrome tab casting (works without code, limited resolution), or WebRTC from the casting page (filtered canvas plus episode audio) into the custom receiver, which plays it as ordinary video without reading pixels. WebRTC resolution and frame rate on this TV are not tested. No decision yet.
- L20 (2026-12-31): the user chooses to test WebRTC. The spike now has a sender page (`sender.ts`, `pipeline.ts`: the PC filters the episode and streams picture and sound) and a receiver that plays it and reports what arrives (`main.ts`). The still-picture viewer was removed. Loop test on the PC with Performance and H264: 1080p sent 24 fps, received 23; 4K sent 22, received 21, about 4 Mb/s, nothing dropped. TV run pending.
- L21 (2026-12-31): first WebRTC run on the TV. With Medium at 4K the receiver reported 3840x2160 at a median 22 fps (last samples 21 to 24) of the source's 23.974; unfiltered 1080p arrived at 24. Bit rate stayed low, about 1 to 4 Mb/s. There were short drops to 1 to 7 fps, cause unknown. The Performance rows of this run are mixed with a PC loop tab that was left open, so they are not used; log lines now carry a run tag. The sender page offers all five filters; High and Ultra are not measured on the TV. Picture quality not yet judged by the user.
- L22 (2026-12-31): the user asks to be able to pause. The sender page has Pause/Resume, -10 s and +30 s, and OK on the TV remote toggles pause (not tried on the TV). Pause and seek checked on the PC. When the sender tab is hidden the browser drops it to 1 frame per second, so the tab has to stay visible; this may explain the short drops of L21.
- L23 (2026-12-31): the user wants the app's presets, which combine filters, including Ultra+. The sender page now offers exactly the five presets of `PRESET_SETTINGS`, by default at each preset's own output size (Performance and Medium 1080p, High 1440p, Ultra and Ultra+ 2160p); CAS alone was removed. Filter time on the PC, 1080p / 2160p output, budget 41.7 ms: Performance 11.8 / 20.8, Medium 12.8 / 33.6, High 21.9 / 46.3, Ultra 21.1 / 46.3, Ultra+ 24.7 / 49.9 ms. So High, Ultra and Ultra+ do not keep up at 4K on this PC.
- L24 (2026-12-31): "no vale la pena siento que la mejora nativa del tv es mejor descato filtros y pas mejor a la creacion de la interfaz del custo resiver real". S4 withdrawn, A6 and the filter parts of A2, A7 and A8 removed; the WebRTC route is dropped with them. S5 to S7 copied from the approved mockups (their image enhancement screens are left out). The spike in `scripts/cast-spike/` stays uncommitted; its local server and public tunnel are stopped.
- L25 (2026-12-31): "luego miramos que hacer con chromecast antiguos o tv desactualizadas para que sean compatibles con talwind 4 y astro primero contruye". Deferred follow-up: old Cast devices and TV browsers below Tailwind 4's floor (about Chrome 111). The receiver is built for current devices first; not tested on any older one.
- L26 (2026-12-31): "ya levante doker verificalo con info real" and "que sea exactamente igual al mockup". Screens rebuilt from the mockup markup and checked at 1280x720 with the real catalog (Frieren, episode 7) and a fake Cast SDK: splash, loading, info bar, paused, skip, up next, error, buffering, change toast. A2, A3, A4, A5 and A7 are implemented, uncommitted; A8 and the docs of A9 are not. Not checked on the TV. Differences with the mockup that remain: the error screen does not claim a server failover the app does not do while casting, and the seek thumbnail needs a source with a storyboard. Added to A3: the receiver policy also allows the SDK's Shaka Player host.
- L27 (2026-12-31): first test on the TV (Google TV, custom receiver), user report verbatim: "funciona solamete hay que corregit ¿r temas de ui y de ux pero la velocida de reproduccion adelantar atrazar cambiar de resolucion, lo que no funciona es cambiar el audio a otro ideoma no me gusta que el reloj ese  la pantallas no son nada parecidas la imagen y el degradado con la infodel anime aparece al instante no da por lo menos unos segundos sin actividad, metira el cambio de resoluciono no funciona, necesito que subas esta rama todo eso lo corregire despues no merges solo sube". Reading: casting works, with playback speed and seeking. Pending, to be corrected later, none reproduced or diagnosed yet:
  - Changing the audio language does not work.
  - Changing the resolution does not work.
  - The clock on screen is not wanted.
  - The screens on the TV do not look like the mockup (the browser check of L26 did not predict the TV).
  - The paused view (artwork, gradient and anime info) appears at once; it should wait a few seconds without activity.
  - General UI and UX corrections.
- L28 (2027-01-01): "Ya hay una rama que empezó con la implementación del custom receiver pero se dejaron varios temas anotados corrigelos para poder completarlo". The items of L27 and A8 are implemented; A9 keeps the TV check and the publication. Causes and changes:
  - Audio and resolution: the page changed its own hls.js, but the URL sent to the TV stayed the same, so nothing reached it. The cast URL now carries the choice and `/api/stream` narrows the master playlist. A paused TV stays paused.
  - Clock: off by default; "TV screen" can turn it on.
  - Look: sizes set in px (`text-10`, `text-11`, shadows, borders) did not follow the doubled root size, so that text was half as large as in the mockup; also fixed: play and pause glyphs swapped, accent steps, wording, icons, splash card position. Checked at 1280x720 with a fake Cast SDK and placeholder artwork.
  - Paused view: the details wait six quiet seconds; the progress bar still shows at once.
  - Also found: the episode arrived after the loading screen, every reload announced a change, and it reopened a closed up next card.
  - Decided here: no list of TVs under "Playing on" (the browser owns it); the skip ticket and the up next card sit above the progress bar when both show.
  - Not checked: anything on the TV; a real multi-audio episode end to end; the panel next to a live Cast session. `color-mix` needs Chrome 111, the floor L25 already accepts.
- L29 (2027-01-01): "ahora  vamos a hacer la version optimizada para tv y control". Part B starts. The two open questions take their default so the work is not blocked; both are easy to widen later:
  - Q2: anime only (home, search, detail, player), as in L6.
  - Q3: the normal account form, drawn inside the TV layout at `/tv/login` and reachable with the remote. No pairing by code (S3).
  - B0: the floor stays at Chrome 111 (L25). The user's TV reports Chrome 140.
  - Navigation uses Astro's client router, so pressing an episode still counts as the user's gesture and it starts with sound.
  - TV browsers often turn Back into "history back" instead of a key. The settings panel of the player is therefore a history entry (`#settings`), closed by either one.
  - The player page mounts its own light shell instead of `MediaShell`: same engine, media layer and subtitles, no mini player, queue or desktop bars.
- L30 (2027-01-01): "en el sing hay que poder autentica por qr o codigo, solo veo busqueda de anime pero esta ignorando las de anime musica y mangas". Q2 and Q3 of L29 are reversed (S8):
  - Sign-in: `/tv/login` shows a QR and a code; `/link` on the phone shows the device and asks. Built on the device authorization plugin of Better Auth, with the session handed over in a cookie, never in the page. New table `device_code` (migration 0068). Providers are left out of the TV: their pages cannot be used with a remote. The password form stays.
  - Manga and music: rails on the home and the search, `/tv/manga/<id>`, a reader and a song page, on the same engines as the web.
  - Found on the way: pressing Back right after opening the settings of the player left the page; fixed.
- L31 (2027-01-01): "en los capitulos de tv no se ven las imagenes ni tumbnails, porque?". The list of chapters of a manga dropped the cover the service returns; it now shows the cover of the volume, or of the work. The cards of anime episodes draw the image they are given in the browser check; the catalog used for it has no artwork, so real images were not seen.
  - Not checked: anything on a real TV.
- L32 (2027-01-01): "la version de tv permite hacer las mismas funciones que la para otros dispositivos que funciones que falta podrian adaptarse tal cual, cuales hay que recortar y cules serian muy complejas para untv" and, after the answer, "no puedo probar ahora crea las funciones la depuracion despues" (S9):
  - As they are: my list, watch order, related works, adaptations, calendar, trailer, songs of an anime, pages of characters, people, studios and artists.
  - Trimmed: catalog filters as rows of buttons; ten preferences; queue of a song to see and jump, with no reordering; news as headline, picture and text.
  - AniParty was built for watching and then removed, never published: "yo quitaria las anime parties".
  - Left out: AniParty, real-time image enhancement, writing in the chat, search by image, sign-up, review of news, account security, legal pages.
  - The navigation shows icons; the page on screen and the entry with the focus write their name.
  - Found on the way, in code already pushed: the guard of the "Full screen" button used the same attribute as the button on `<html>`, so any press asked for full screen and then hid the whole page. Fixed and covered by a test.
  - Not checked: anything on a real TV, and real artwork (the local catalog has none).
- L33 (2027-01-01): "en el inicio esta recortado no hay spotlight no hay cta de discord ni los cta de las portadas porque razon?", "si  y los cta de las otras paginas?" and "la idea de esta adaptacion es hacerlo compatible con control y lo que no se vea bien en tv modificarlo, no recortar por completo la app" (S10). The home had been cut down by choice, not for a technical reason; from here on TV mode adapts and does not cut:
  - Home: every featured anime, the sections of the site (kept for an hour, so Back finds the same card), Discord with a QR, news and the search call.
  - New `/tv/anime`, `/tv/manga` and `/tv/music` with the sections of their landings; magazines get a page and the catalog a filter by reader.
  - The spotlight, the banner and the closing calls are the components of the site. The focus engine learnt to use choices hidden under a label, and links of the site open their TV page (`bindTvLinks`).
  - Fixed on the way: Down could get stuck in the calendar after the hours moved a card to another day; a button that was disabled while it worked lost the focus.
  - Still out: AniParty (asked for), search by image, real-time image enhancement, chat, sign-up, review of news, account security, legal pages.
  - Not checked: anything on a real TV, and real artwork.
- **L34** (2027-01-01, testing on the TV, branch `fix/cast-tv-splash`): fixed the splash breakpoint and TV scale; held or double-handled OK and arrow keys (the Cast SDK also handled them, so seeks jumped 20 s); the sender takes the session back after a reload; the skip card leaves after 5 s and returns with the info bar or focus; optional episode thumbnail next to the title when the bar is raised; the TV announces a subtitle change and the sender confirms what it sent; bar, thumbnail, subtitles and a smaller skip card stack without overlap; a tab change no longer pauses or floats the player while casting. Also: the TV receiver brings its subtitle track back if the Cast player drops or disables it (cause inferred, subtitles reported fine afterwards); an Android with no touch screen is offered TV mode; the cast button shows on upright phones. Speed, quality, audio and skip changes are announced on the TV and on the sender; the receiver names the series and episode in its status text. Earlier open report, now answered: subtitles stop after disconnecting was not reproduced in the page.
- L34 (2027-01-01): the user reports the music and manga receiver missing and its data wrong, approves the new mockup screens and adds the end-of-chapter and no-source pages.
- L35 (2027-01-01): audio change announced as resolution, no loading screen, old stream kept playing.
- L36 (2027-01-01): switching to the Latino dub fails at times; its mp4 index takes 13 s to arrive.
- L37 (2027-01-01): lyrics switched on at the PC did not show on the TV.
- L38 (2027-01-01): song cover blinks with video; volume jumped to 100.
- L39 (2027-01-01): the manga end card ignores the queue.
- L40 (2027-01-01): nothing goes on to the queue when an item ends.
- L41 (2027-01-01): "Up next" always shows the next episode.
- L42 (2027-01-01): a separate row for automatic queueing.

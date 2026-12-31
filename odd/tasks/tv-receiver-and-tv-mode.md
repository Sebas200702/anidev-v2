# Custom Cast receiver + TV mode

Two deliverables: a custom Google Cast receiver whose UI, subtitles and image filters are driven from the casting device, and a TV-optimized section of the web that a TV remote can navigate.
Branch: claude/kind-volta-tqqhaz. Delivery: plan only, no source written yet. Runner: bun test (`vitest` imports) + Playwright.

## Specs

- S1: "hacer un custom cast resiver para anidev [...] a diferencia de los nativos el custom debe permitir personalizar la ui, los subtitulos y activar los filtros de mejora de imagen todo controlado desde el teléfono o dispositivos que transmite"
- S2: "hacer una versión optimizada para tv, que se pueda navegar correctamente con control de tv adaptada"
- S3: "has el plan de el custom receiver de Chromecast, la versión web optimizada para tv y control ya nada más"

Out of scope (S3, "ya nada más"): install button / PWA manifest, native Android TV app, pairing by code, Samsung / LG / Roku / Fire TV SDKs, AirPlay changes, hand-off to external apps.

## Tasks

### Part A — custom Cast receiver (S1)

- A0 (user): register in the Google Cast SDK Developer Console (one-time fee), create a Custom Receiver pointing at the production receiver URL, register a test Cast device by serial. Blocks A1 and every on-device check. A Roku TV cannot serve as the test device.
- A1 (spike, on device): a throwaway receiver page that answers, with numbers written to `## Log`: does a signed `/api/stream` HLS source play; which CSP the receiver needs (the site policy in `src/config/csp-sources.ts` has `connect-src 'self'`, which probably blocks the SDK's local platform socket); custom message round trip; page resolution; is WebGL present and can a video frame reach a texture, at what frame rate with the cheapest Anime4K preset. Gates A6.
- A2: `@player/cast/protocol` — versioned message schema (zod) for the namespace `urn:x-cast:app.anidev.player`: sender → receiver `ui`, `subtitle-style` (the full `SubtitleStyle`, not the reduced `CastTextStyle`), `enhance` (`FilterSettings`); receiver → sender `capabilities`, `state`. Pure encode/decode and reducers, tests first.
- A3: receiver page `src/pages/cast/receiver.astro` on the site origin (stream URLs stay same-origin): CAF bootstrap, `PlayerManager` kept as the playback engine so the existing media commands keep working, load interceptor, its own CSP and `noindex`, no site shell.
- A4: receiver UI with the design tokens: splash/idle, loading, playback overlay (series, episode, progress, paused), buffering, error, up-next; every element switchable by the `ui` message.
- A5: subtitles drawn by our overlay from the WebVTT tracks with the full style (font, size, color, background, outline, position); CAF's own text rendering off.
- A6 (only what A1 proved): capability probe on the receiver, reported to the sender; the `enhance` message applies the presets the device can hold; unsupported presets are never offered.
- A7: sender — app id from `PUBLIC_CAST_APP_ID` (unset keeps `DEFAULT_RECEIVER_APP_ID` and today's behavior); namespace channel in `google-session.ts`; `CastControl` gains `setUi`, `setSubtitleStyle`, `setEnhance` and `getCapabilities`; `followSettings` forwards `prefs.enhance` and the full subtitle style.
- A8: casting panel in the player (the phone is the remote): TV interface options, subtitle style, image filters limited to the reported capabilities.
- A9: update `docs/specs/player/cast.md`; showcase entries; verification gate; (user) publish the receiver in the Cast console.

### Part B — TV mode (S2)

- B0 (decision + survey): browser floor for TV. The site builds on Tailwind 4 (needs roughly Chrome 111+); record which TV browsers pass and whether `/tv` ships a compatible stylesheet for older ones. Needs the user's answer on Q2.
- B1: focus engine — pure spatial navigation (next focus from rectangles + direction, focus memory per container), key map (arrows, Enter, Back as `10009` / `461` / `Escape` / `Backspace`, media keys). Tests first. Pointer input keeps working beside it.
- B2: `/tv` layout: safe-area margins, 1080p type scale, visible focus ring, no hover-only affordances, no site shell; a dismissible suggestion to open `/tv` when the user agent looks like a TV (never a forced redirect).
- B3: TV home: rails (continue watching, season, trending) as horizontal lists with focus memory and windowed rendering.
- B4: TV search: input that opens the TV keyboard, results grid.
- B5: TV anime detail: play/resume, episode list.
- B6: TV player on the existing episode engine: left/right seek, Enter play/pause, up/down opens controls, Back closes the top layer; focusable settings (audio, subtitles, quality, enhance); skip segment and next episode.
- B7: performance pass for weak TV hardware (no heavy blur or large animations), keyboard-only Playwright specs for B3–B6.
- B8: `docs/specs/tv/spec.md`; showcase entries; verification gate.

Order: A0 → A1 first (cheap, decides A6). A2–A5 and B1–B2 do not depend on each other and can run in parallel. A6–A8 follow A1; B3–B7 follow B2.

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

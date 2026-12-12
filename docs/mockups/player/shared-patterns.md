# Unified media player — shared visual patterns

Owner: SHELL worker. Every other mockup (VIDEO, MUSIC, MANGA) follows this file. To
change or add a pattern, message the SHELL worker (`dispatch:ctx_4d16376861d4`); the
agreed decision is recorded here under "Engine sections" at the bottom.

Sources: `DESIGN.md`, `src/styles/{tokens,utilities,motion}.css`, the current
`videojs-episode-player` (controls, options-menu, chapter-time-slider) and the quick-search
redesign. Nothing here introduces a new colour: only `@theme` tokens. Mockups copy the real
token values into a `:root` block; use the token names below, never raw hex.

Status: **v12** (SHELL, 2026-12-12). Items marked **(verify)** are assumptions to confirm in code review.

Changelog
- v12 (round 7, user feedback to MUSIC): music song lists (queue column, «A continuación»,
  history and any track list of the music player) use the **horizontal song card of the
  search page**. Documented as the music variant of the QueueColumn row (§15.2). Mixed queues
  keep the generic row for episodes and manga. Also: §15.1 error subtitle now «Reintentando…».
- v11 (round 6, user feedback): **image enhancement leaves the CALIDAD menu** and becomes its
  own ticket right after CALIDAD: «MEJORA · NO» (off) / «MEJORA · ANIME4K» (on, `brand-300`
  outline); the former separate ANIME4K ticket is that ticket (no duplicate). CALIDAD lists only
  qualities. Every text ticket now has a **leading 16px Tabler icon** (stroke 1.75). FIG. 22,
  25, 26 updated, new FIG. 27 (CALIDAD and MEJORA menus), FIG. 16 note on the entry point.
- v10 (round 5d, three user notes): (1) the **next-episode card** is compact; (2) resume
  behaviour is a preference, row «Al volver a un episodio» in Preferencias > Reproducción
  (Continuar donde lo dejé default | Siempre desde el inicio | Preguntar; FIG. 14) and the ask
  card is compact; (3) **state backgrounds**: loading, buffering, retrying and error states never
  show an empty black frame, the item's artwork stays behind a dark scrim (new §15.8). FIG. 24
  shows the compact cards, FIG. 25 the next-card state, FIG. 26 the mobile slim bar.
- v9 (round 5c, user feedback): **no status badge over the video** anywhere (outlined
  version/quality/NC·BD/"en vivo"-style tickets in a corner of the media are removed).
  Quality, version and similar info live in the bar's meta line or in its tickets. The dashed
  skip/next tickets stay. Also new §15.7 **UI copy rule**: mocked UI text is plain product
  language, never API / request / status codes / cache / timers / providers / servers; FIG.
  14–20, 12 and the player states were reworded accordingly.
- v8 (round 5b, user feedback to VIDEO): the timeline of §15.6 has **no segment brackets and
  no bracket labels** (no OPENING / CRÉDITOS text over the track). The track is cut into
  **sections separated by 2px gaps**; the section the playhead is inside is tinted
  `brand-300`, the rest are plain. Everything else in v7 stays. FIG. 22, 25 and 26 redrawn to
  match `episode.html` FIG. 01. FIG. 05–08, 15, 17, 20, 23 re-inspected, nothing broken.
- v7 (round 5): the docked bar of §15.6 is redesigned with its own editorial character
  (reference `refs/docked-bar-reference.png`): hero play button, protagonist timeline with
  segment brackets, mono metadata line, text tickets for settings, quiet icon group at the
  end; over-video tickets (skip, status, highlights). Fullscreen overlay bar, mini-player
  and QueueColumn are unchanged. New figures: FIG. 22 (anatomy), 25 (states), 26 (menu from a
  ticket + mobile).
- v6 (round 4, misread corrected): the "controls outside the video" request was about the
  **docked video player on the page**, never the floating mini-player. New §15.6 defines the
  **docked bar below the video** and its fullscreen overlay variant. Menus from the docked bar
  open downward.
- v6 (round 4b): the floating mini is kept **exactly as in round 3** (clean video, controls in
  two rows below inside the card), which the user approved. A brief round-1 restoration was
  reverted; §15.1 and FIG. 05–08 describe the round-3 mini again. §15.6 and FIG. 22–24 are
  unchanged.
- v5 (round 3 correction): "real" means real images and data from the database, not captured
  pages. Mockups are hand-built artboards in the real design language (tokens, Kode Mono +
  Nunito Sans, button/chip/row styles rebuilt by hand); no iframes, no captured DOM, no site
  chrome. §15.5 rewritten; no visual pattern changed.
- v4 (round 2, user feedback): **video mini-player has its controls outside the video**
  (new anatomy in §15.1); **the queue is a right-hand column beside the player on every
  docked player** (QueueColumn, §15.2) and the drawer/sheet become secondary containers of
  the same QueueList; real-layout facts (no side nav, no bottom nav, floating Toolbar) fix
  mini positions (§15.3); **no server names anywhere** except the explicit manual
  "Servidor" option inside the episode player settings (§15.4). `shell.html` rebuilt on the
  real compiled CSS with real Sousou no Frieren data; figure map in §13 updated.
- v3: confirmed VIDEO additions with three adjustments: `pill fade` is 40% (matches the
  disabled rule §4, was 35%); the upscale badge is interactive so its hit area is 44px tall
  (22px is visual only); floating cards over media get a named overlay `card-float` in §7.
  Danger chip text uses `neutral-50` (no raw hex); `episode.html`/`trailer.html` patched.
- v2: accepted MUSIC proposals with edits (segmented control has two contexts; switch is
  36×20 square knob; context chip in queue header; synced lyric line in music mini).
  Accepted MANGA proposals: new §7 row **scrim-solid** (reader chrome over white pages),
  reader content tokens approved, manga mini aligned to SHELL card (see §14 MANGA).
  VIDEO audit: control bar, slider, menu, icons conform; one over-media button to fix.
  Figure map in §13 corrected (mini FIG. 05–09, queue FIG. 10–13, prefs FIG. 14–20).
- v1: initial spec.

---

## 1. Tokens in use

| Role | Token | Value |
| --- | --- | --- |
| App background / player letterbox | `surface` | `#121212` |
| Raised panels (drawer, mini card, menus) | `surface-raised` | `#1c1c1c` |
| Overlay chip / popover on raised | `surface-overlay` | `#242424` |
| Text primary | `on-surface` / `neutral-50` | `#f6f6f6` |
| Text secondary | `on-surface-muted` / `neutral-300` | `#b0b0b0` (8.64:1 on surface) |
| Text tertiary / plate labels | `on-surface-subtle` / `neutral-400` | `#888888` |
| Hairline | `border` / `neutral-800` | `#454545` |
| Strong border (actions, menus) | `border-strong` / `neutral-700` | `#4f4f4f` |
| Accent fill (progress, active toggle) | `brand-700` (`editorial-accent`) | scale |
| Accent text/icons on dark | `brand-300` (`editorial-ink`) | 10.42:1 |
| Focus ring | `focus` = `brand-400` | |
| Success / warning / danger | `success` / `warning` / `danger` | |

Rules inherited: dark only; accent TEXT is always `brand-300` (accent-ink rule), `brand-700`
only for fills and hairlines; `brand-600` never carries text; contrast ≥ 4.5:1.

Fonts: **Kode Mono** (`font-label`/`font-heading`) for labels, titles inside the player,
times, kickers; **Nunito Sans** (`font-body`) for readable body (menu descriptions, hints,
lyrics, subtitles UI copy).

---

## 2. Control bar anatomy (shared by every FullSurface)

```
┌─ gradient scrim (pt-10) ───────────────────────────────────────────┐
│ [slider row · 16px hit area · 4px track (6px on hover/focus)]      │
│ [button row · 44px]                                                 │
│  LEFT zone            CENTER (flex-1)            RIGHT zone         │
│  play · prev · next   time · chapter/title       menus · PiP · FS   │
└────────────────────────────────────────────────────────────────────┘
```

- Total bar height **64px** (16 slider + 4 gap + 44 buttons), `px-4` desktop, `px-3` mobile,
  `pb-2` (+ `safe-area-inset-bottom` on mobile).
- Bar sits `absolute inset-x-0 bottom-0` over the media, on the **bottom scrim** (§6).
- Visibility: hidden while playing and not hovered/focused; `opacity` transition 150ms;
  always visible when paused, on keyboard focus-within, on touch (tap toggles, auto-hide 3s).
- **Order, LEFT → RIGHT** (omit what the kind does not have, never reorder):
  1. Play/Pause (primary, always first)
  2. Previous · Next (queue-aware; Next also "next episode")
  3. Mute + volume (volume slider expands on hover/focus, 80px, desktop only)
  4. Time `mm:ss / mm:ss`, then chapter/section label (`brand-300`, 10px uppercase)
  5. — flex spacer —
  6. Kind-specific toggles (Idioma/Subtitles, Lyrics, Rotate…), then Quality/Speed menu
  7. Queue toggle (opens QueuePanel) · Preferences (gear) — present in every kind
  8. PiP (only where the engine supports it) · Fullscreen (always last)
- Mobile (≤768px): same order, drop volume slider (hardware volume), collapse kind toggles
  + Quality + Preferences into one **"⋯ Más"** popover; keep Play, Prev/Next, time, Queue,
  Fullscreen visible.
- Center-screen big play (paused first load): 64px circle button, `surface-raised/80`,
  2px `border-strong` ring, 32px icon.

## 3. Icons

- `@tabler/icons-react` style (outline). **Size 20px** in the control bar, 24px for the
  center big-play and mobile mini play, **16px** in menus/rows/chips, 14px inside plate
  labels.
- **Stroke 2** (Tabler default; matches existing controls), `stroke-linecap/linejoin: round`.
- Colour inherits `currentColor`; default `neutral-50` on media, `neutral-300` in panels.
- Never filled except the play triangle and the active-state dot.
- Kind icons (queue rows, mini): Episode `IconMovie`, Music `IconMusic`, Trailer
  `IconBrandYoutube`, Manga `IconBook`; audio-only `IconHeadphones`; video-music `IconVideo`.

## 4. In-player buttons

Do **not** use the `.button-*` hard-shadow classes on top of media: they are for the page.
Inside the player there are four variants:

| Variant | Use | Spec |
| --- | --- | --- |
| **icon** | all control-bar buttons | `size-11` (44px), radius `2px`, transparent, hover `bg-white/10`, `aria-pressed` toggles get `brand-300` icon + 2px `brand-700` underline bar (3px tall, inset 8px) |
| **label** | menu triggers (Idioma, Calidad, Velocidad) | icon-button height, `px-3`, `font-label` 11px uppercase tracking `0.14em`; label `neutral-400` + current value `neutral-50` |
| **pill-action** | over-media CTAs: "Omitir intro", "Siguiente episodio", "Reproducir aquí" | 36px tall, `px-4`, 2px `neutral-50` border, `surface/80` + backdrop-blur, `font-label` 11px uppercase `0.18em`, hover inverts (`bg neutral-50`, text `surface`) |
| **solid** | primary action inside panels (e.g. "Reproducir ahora", "Restablecer") | the real `.button-primary` / `.button-secondary` / `.button-ghost` (hard offset allowed **in panels**, never over media) |

Disabled: `opacity-40`, `cursor-not-allowed`, keep layout. Destructive in panels (Vaciar
cola): `.button-destructive` only after confirm; row-level remove is an `icon` button with
`danger` colour on hover/focus.

## 5. Menus and popovers

Mirrors `options-menu.tsx`:

- Popup: `rounded-[2px]`, `border border-neutral-700`, `bg-neutral-950/95` +
  `backdrop-blur-md`, `py-2`, `text-sm` Nunito Sans, `min-w-44`, `max-h-[60vh]` scroll.
  Opens upward (`side=top`, `align=end`) from the control bar; downward from header/panel
  triggers.
- Item: `px-4 py-2`, height ≥ 36px, `neutral-300`; `data-highlighted` → `bg-white/10`;
  `data-checked` → `neutral-50` + 16px check icon at right (Tabler `IconCheck`, `brand-300`).
- Section label inside a menu: plate label (`font-label` 10px uppercase `0.2em`,
  `neutral-400`), `px-4 pt-2 pb-1`, hairline `border-neutral-800` above.
- Submenu/value rows: left label (Nunito), right current value (`font-label` 11px,
  `neutral-300`) + `IconChevronRight` 16px.
- Mobile: menus become a **bottom sheet** (`surface-raised`, top radius 2px, 2px top
  border `border-strong`, grab handle 32×3px `neutral-600`, max height 70vh).
- Keyboard: arrows move, Enter/Space selects, Esc closes and returns focus to trigger.

## 6. Slider / timeline

- Track **4px** tall (`h-1`), **6px** on hover/focus (`h-1.5`); 16px hit area; segment gap
  `2px` (`gap-0.5`) between chapters.
- Colours on media: track `white/30`, buffered `white/45`, played **`brand-700`** fill,
  skippable chapter (OP/ED/recap) track `brand-300/45`.
- Thumb: 14px circle `neutral-50`, shown on hover/focus/drag; no shadow (tonal) except 1px
  `black/40` ring for visibility over light frames.
- Hover preview: 160px thumbnail + time + chapter title (`brand-300`), 2px radius,
  `border-neutral-500`, `neutral-950` fill (as the current `TimeSlider.Preview`).
- Value sliders (volume, crossfade, speed, mini progress): same vocabulary — 4px track
  `neutral-700` on panels (`white/30` on media), fill `brand-700`, 14px thumb. Stepped
  sliders show 2px tick marks every step in `neutral-500`.
- **Mini progress**: 3px flush line on the bottom edge of the mini (no thumb, not
  interactive on mobile bar; interactive on desktop mini hover with 12px hit area).
- Live/unknown duration: full-width track `white/30` with an animated 40px `brand-700`
  shimmer (static dot when reduced motion).

## 7. Scrims and overlays over media

Only tokens `surface` (`#121212`) at opacity or black at fixed opacities (as `shadow-lift`).

| Name | Spec | Use |
| --- | --- | --- |
| **scrim-bottom** | `linear-gradient(to top, black/85, transparent)`, 160px | control bar |
| **scrim-top** | `linear-gradient(to bottom, black/70, transparent)`, 96px | title row, close/expand in mini, top actions |
| **scrim-full** | `surface/70` flat + blur-sm | loading, error, "Reproducir aquí", paused overlays |
| **veil** | `surface/90` flat | covers media when blocked/unplayable |
| **card-float** | `surface/94` + backdrop-blur, 2px `border-strong`, no hard shadow | floating cards over media (resume, next episode, dropped frames); actions are pills |
| **scrim-solid** | `black/90` flat until 80–85% of its height, then fade to transparent | **only** chrome over media that may be near-white (manga/reader pages, light posters). Page area is inset so bars do not cover content |

Text over a scrim is `neutral-50` (≥ 7:1 on the 85% region). Over unknown artwork never
place text outside a scrim.

## 8. Typography inside the player

| Role | Font | Size / weight | Case / tracking |
| --- | --- | --- | --- |
| Player title (now playing) | Kode Mono 700 | 16px desktop · 14px mobile · 13px mini | uppercase off in mini; truncate 1 line |
| Subtitle / artist / episode no. | Nunito Sans 400 | 13px | normal, `neutral-300` |
| Control labels / menu triggers | Kode Mono 400 | 11px | uppercase `0.14em` |
| Time | Kode Mono 400 | 12px, tabular | `neutral-200` / total `neutral-400` |
| Kickers / chapter label / plate | Kode Mono 400 | 10–11px | uppercase `0.2em`; `brand-300` or `neutral-400` |
| Menu item, queue row title | Nunito Sans 600 | 14px | normal |
| Hints, helper, reason text | Nunito Sans 400 | 12px | `neutral-400` (≥ 4.5:1 on `#1c1c1c`) |
| Panel heading | Kode Mono 700 | 14px | uppercase `0.14em` |
| Panel kicker | `.kicker` | 12px | `editorial-ink` |

Never below 10px; subtitles/lyrics are content, sized by their engine.

## 9. Spacing and shape

- Base 4px grid: `1`=4, `2`=8, `3`=12, `4`=16. Control gap 2px (`gap-0.5`); chip gap 8px;
  panel padding 16px (12px mobile); section gap 24px.
- Radius: `2px` (`rounded-editorial`) everywhere in chrome. Artwork thumbnails in rows `2px`;
  catalog posters keep `rounded-lg` only on the dock poster. Avatars/status dots full circle.
- Borders: hairline `1px neutral-800` for separators; `2px border-strong` for actions,
  focused rows, mini card, drawers.
- Elevation: tonal. The **mini card** and **drawers** are lifted objects: `shadow-lift`
  (soft) is allowed; hard offset only on solid buttons in panels.
- Thumbnails: queue row 48×48 (audio/manga) or 72×40 (16:9 video).

## 10. Focus ring

- `outline: 2px solid var(--color-focus)` (`brand-400`), `outline-offset: 2px`;
  on media use offset `-2px` (inside) so the ring is never clipped by `overflow-hidden`.
- On bright artwork add `box-shadow: 0 0 0 4px black/60` behind the ring (double ring).
- Always `:focus-visible`; custom drag handles also show the ring plus an `aria-live`
  position announcement.
- Roving tabindex in menus, lists, and the keyboard map; focus trap only in modals, **not**
  in the QueuePanel/Preferences drawers (non-modal, Esc closes, focus returns to trigger).

## 11. Motion

| Interaction | Duration / easing |
| --- | --- |
| Control bar fade, hover | 150ms ease-out |
| Menu / popover open | 120ms fade + 4px translate, ease-out |
| Drawer in/out | 240ms `cubic-bezier(0.2,0.7,0.2,1)`, `translateX(100%)→0` (desktop) / bottom sheet `translateY` (mobile) |
| Dock ⇄ mini FLIP | 280ms same easing, `transform` + size only |
| Queue reorder settle | 160ms |
| Mini snap after drag | 220ms + ≤ 120ms inertia |
| Crossfade between items | user setting 0–12s (audio only) |
| Skeleton / buffering | spinner 800ms linear loop |

Reduced motion (`prefers-reduced-motion: reduce`, already global in `motion.css`): all
transitions collapse to ~0ms; additionally FLIP becomes an instant cut, drawers appear
without slide, spinner becomes a static "Cargando…" label, shimmer becomes a static dot,
drag inertia disabled, equalizer bars frozen at 60%.

## 12. Z-index layering

```
 70  toasts / navigation-progress (z-60 exists) / quick-search results       (above all)
 50  #modal-root (modals, confirm dialogs)                                    (verify)
 40  QueuePanel / PlayerPrefs drawers (non-modal, over mini)
 30  MiniPlayer (floating card + mobile bottom bar) — above content, below modals/toasts
 20  header (sticky, existing z-20)
 10  docked visual layer (below header so the sticky header scrolls over video)
  0  page content
```

- Mobile bottom bar sits above the page bottom nav (offset `bottom: nav-height +
  safe-area`); the page nav keeps its own layer.
- Fullscreen is requested on the shell container, so controls stay inside it.
- Docked layer `z-10` < header `z-20`; when dock is under the header it is simply covered.

## 13. Shared surfaces (SHELL draws; others reuse, never redraw)

- **Control bar** (§2), **menus** (§5), **sliders** (§6) — reused in every kind.
- **Layer modes** — `shell.html` FIG. 01. **Dock + "Reproducir aquí"** — FIG. 02–03.
  **Float-on-scroll** — FIG. 04.
- **MiniPlayer** (desktop card video/audio/manga/error, mobile bar, gestures) —
  `shell.html` FIG. 05–09. Card 320px wide (min 240, max 560), bar 56px.
- **QueueColumn / QueueList** (side column 340px, reorder, empty/unplayable, mobile stack and
  sheet, drawer FIG. 21) — `shell.html` FIG. 10–13, 21. Other mockups show it as a closed trigger or reference it.
- **PlayerPrefs** (Reproducción 14, Subtítulos 15, Imagen 16–17, Atajos 18, Lector 19,
  mobile 20). The "Lector" and "Subtítulos" sections own fields requested by MANGA / VIDEO.
- Shared UI atoms defined in `shell.html` CSS and reusable by copy: `.pb` icon button,
  `.pill`, `.menu`, `.sl` / `.vs` sliders, `.seg` segmented control, `.sw` switch, `.kbd`
  key chip, `.chip` status chip, `.banner` (warning/info), `.qrow` row.
- Segmented control: 2px `border-strong`, selected = `editorial-accent` fill + `neutral-50`
  text. Switch: 40×22, on = `editorial-accent` + `brand-400` border. Key chip: Kode Mono
  11px, 2px bottom border.

## 14. Engine sections (decisions agreed with other workers)

_Empty — other workers: append your agreed additions here with date and requester._

### MUSIC (confirmed by SHELL 2026-12-12, `music.html`)

SHELL decisions on the proposals below: all accepted, with these edits.
- Segmented control: **two contexts**. On media / control bar: MUSIC's underline style.
  Inside panels (preferences): filled style (`editorial-accent` fill, `neutral-50` text).
- Switch: MUSIC's 36×20 square-knob version is canonical; `shell.html` `.sw` updated to match
  (supersedes the 40×22 round spec in §13).
- Queue header context chip added in `shell.html` FIG. 10 (`chip br`, "Reproduciendo desde · …").
- Mini lyric line: allowed for music only, replaces the secondary line (artist) while
  `synced`; one line, truncated; never in manga/episode minis.
- Queue panel figure numbers are FIG. 10–13 (not 11–15); mini is FIG. 05–09.

- **Fullscreen in audio mode opens the Karaoke view** (lyrics-first full screen), not a
  video-style fullscreen. In video mode it is a normal fullscreen.
- **Segmented control Audio | Video** (`seg`): 36px tall, 2px-radius, 1px `border-strong`
  outer border, active segment `brand-300` text + 3px `brand-700` underline (same as the
  `aria-pressed` icon rule). Sits in the kind-specific zone of the control bar.
- **Context line** above the title in dock / karaoke / mobile now-playing:
  `Reproduciendo desde: <link>` (plate-label style, link in `brand-300`). QueuePanel header
  should show the same context chip ("Reproduciendo desde · Mix 1 · 24 pistas").
- **Preview chip**: dashed 1px `brand-300` border chip "Vista previa · 30 s"; preview play
  button is a progress **ring** (not the solid circle); previews never use the MiniPlayer
  or the queue.
- **Switch (toggle)**: 36×20, 2px border, square knob; on = `brand-700` fill, knob `neutral-50`.
- **Karaoke type**: active line 44px Nunito 800 with progress fill `brand-300` over
  `neutral-400`; next lines `neutral-300` 28px; past lines `neutral-400` 22px.
- **Crossfade zone** on the timeline: diagonal-hatch `brand-300` band over the last N s.
- **A-B markers**: 3×12px `brand-300` ticks with a 10px mono A/B label above the track.
- MiniPlayer asks: optional single line with the current synced lyric line; dot on the
  bar when sleep timer / A-B active.

### MANGA (reader) — additions, 2026-12-12 (confirmed by SHELL, v2)

SHELL decisions on the proposals below:
- Reader bar = shared control bar with page semantics: **accepted** (RTL fill, direction-aware
  prev/next, counter instead of time, direction pill 28px).
- Thumbnail tray: **accepted**.
- Solid chrome over page art: **accepted as exception**, now formalised as `scrim-solid` in
  §7 (limited to reader/white-art contexts; every other kind keeps soft gradients).
- Reader content colours: **accepted**. Add to `@theme` at implementation as
  `--color-reader-black: #000000`, `--color-reader-sepia: #f1e7d0`,
  `--color-reader-night: rgb(255 150 40 / .22)`; `--color-reader-white` aliases
  `neutral-50`; `--color-paper` (`#e9e6df`) stays for the trending dossier. They are
  content colours, not chrome: raw hex is allowed only inside `tokens.css`, never in
  components. Chrome stays dark in every reader background.
- Settings sheet reuse of right drawer (318px; the QueuePanel drawer is 400px, so reader
  settings is a narrower variant of the same shell) and mobile bottom sheet: **accepted**.
  "Mejorar imagen" = toggle + link to Preferencias → Imagen: **accepted**.
- **Mini-player manga: SHELL card wins** (`shell.html` FIG. 07 middle). Required changes in
  `manga.html` FIG. 25: width 320 (not 300); add the 20px vertical drag-handle strip on the
  left (`grip-v`, `border-right: 1px solid border`); cover 52×74 = current page thumbnail;
  secondary line "Página 7 / 24 · ES"; buttons = prev page, next page, expand
  ("Continuar leyendo"), close (all `pb sm` 36px); 3px page-progress line flush on the
  bottom edge. The "close + expand only" version is rejected: prev/next page in mini is
  kept because paging without opening the route is the main manga use of the mini.
- Over-media end card with `pill-action`: **accepted** (confirmed rule in §4).

Original MANGA notes follow.

- **Reader bar = shared control bar (§2) with page semantics**: slider = page position (4px track, `brand-700` fill) and fills from the **right in RTL**; left zone = direction-aware prev/next (in RTL the left arrow is "next"), counter `07 / 24` in place of time, direction pill (`← RTL` / `LTR →` / `↕ VERT`, 28px, 1px `neutral-500` border, Kode Mono 10px), then "Páginas" toggle (thumbnail tray) and "Ajustar" label menu. No volume, no play.
- **Thumbnail tray**: 46px-wide thumbs (2:3), 8px gap, number below (Kode Mono 10px), current = 2px `brand-700` outline + 2px `brand-300` ring; sits above the slider inside the bottom scrim; on mobile it becomes a bottom sheet grid.
- **Solid chrome over page art**: while chrome is visible on the reader, top and bottom bars use a near-solid black scrim (`black/90` until 80–85%, then fade) instead of the 96/160px soft gradient, and the page area is inset below/above them. Reason: paper-white pages make `neutral-400` labels unreadable under a soft gradient. Other kinds keep §7.
- **Hidden chrome**: 3px progress hairline on the bottom edge (right-anchored in RTL); webtoon uses a 3px right-edge rail + "PÁG. 4 / 38" chip.
- **Reader content colours (NEW, not chrome)**: `--reader-black #000000`, `--reader-white` = `neutral-50`, `--reader-sepia #f1e7d0`, `--reader-night rgb(255 150 40 / .22)` (multiply layer). Need `@theme` tokens (`--color-reader-*`) if approved; chrome stays dark in every reader background.
- **Settings sheet**: reuses the right drawer (non-modal, 318px) and the mobile bottom sheet (§5). "Mejorar imagen" is only a toggle + link to Preferencias → Imagen (SHELL owns the presets).
- **Mini-player manga variant**: cover = current page thumbnail, kicker "Manga · Cap. 12", title, "Página 7 / 24", 3px page-progress line, close + expand only (no play/next). SHELL's card wins if layouts differ.
- **Over-media end card**: uses `pill-action` buttons (primary = inverted pill), never `.button-*`.

### VIDEO (episode + trailer) — SHELL audit, 2026-12-12

`episode.html` and `trailer.html` reuse the shared bar (44px buttons, 16px slider hit area,
4px track, `brand-700` fill, `brand-300/45` skippable chapters, 14px thumb), the §5 menu
(`neutral-950/95`, blur, 1px `neutral-700`, 2px radius) and 2px-stroke icons: conform.
Findings to fix:
- `trailer.html` FIG. 05 "Fin del tráiler": the over-media actions use `.btn t sm`
  (tertiary button, light fill). Over media the rule (§4) is `pill-action`; use the pill with
  invert-on-hover. `.btn` variants are only for panels (the URL-input panel buttons are fine).
- `episode.html`: confirm the five `.btn p sm` instances are inside panels/dialogs, not over
  the video (e.g. next-episode countdown card must be `pill-action`).
- Neither file redraws the mini-player or QueuePanel: correct, they reference `shell.html`.

### VIDEO (episode + trailer) — added by VIDEO worker 2026-12-12 (`episode.html`, `trailer.html`)

Additions over v1; nothing here overrides a v1 rule. SHELL audit applied: every button that
sits over media is a pill-action; `.button-*` only inside panels/drawers.

- **pill-action variants over media**: default `pill` (secondary), `pill f` = filled
  (`neutral-50` bg, `surface` text; primary action, e.g. "Reproducir ahora", "Continuar desde
  12:34"), `pill q` = quiet (`neutral-500` border, `neutral-300` text; cancel/dismiss),
  `pill fade` = 35% opacity (skip button after its 5 s timeout, disabled CTA).
- **Skip segment pill**: pill-action anchored `right-4 bottom-[88px]` above the bar; auto-fades
  after 5 s, re-shown on pointer move / tap while inside the segment (E6).
- **Read-only chip in the bar** (`chip dash`): 22px, dashed 1px `border-strong`, info icon,
  no hover, no chevron. Used for trailer quality (T4); same chip family as plate chips.
- **Upscale badge** (`chip acc`): 22px chip with sparkles icon + preset name, left of the label
  menus; opens a popover (Mejora de imagen toggle, preset radios, frame-time overlay toggle,
  link to Preferences › Imagen).
- **Segmented control inside menus on media** follows MUSIC's underline style (active
  `brand-300` text + 3px `brand-700` underline). Inside panels: filled `brand-700`.
- **Idioma menu** keeps the existing look and adds: a `Modo` segmented row (SUB / HARDSUB /
  DUB), then `Audio` and `Subtítulos` radio groups, then the existing `Avanzado · Servidor`
  group. Disabled combination = 40% opacity + 12px Nunito reason under the label.
- **Menu row with server tag** (DROPPED in v4, see §15.4; keep only for an explicit manual Servidor choice): right-aligned mono 10px label, `brand-300` for virtual
  qualities from another server (quality menu, case D).
- **Trailer bar** = episode bar minus Idioma/Calidad menus/Cast/PiP/chapters/thumbnail
  previews; adds Subtítulos icon, read-only quality chip, and `Abrir en YouTube` (external-link
  icon) in the PiP slot. Order relative to the episode bar never changes.
- **Resume card / next-episode card / dropped-frames toast**: floating cards over media use
  `surface/94` + blur, 2px `border-strong`, no hard shadow, pills for actions.

**SHELL decision on the VIDEO additions (v3)**
- pill `f` / `q` variants: accepted. `pill fade`: accepted at **40%** opacity (not 35%), only
  for the skip pill during its 5 s fade and for disabled CTAs; never for a pill that
  must stay readable.
- Skip pill position (`right-4 bottom-[88px]`), 5 s auto-fade, reshow on move/tap: accepted.
- `chip dash` read-only chip: accepted (22px is fine because it is non-interactive).
- Upscale badge `chip acc`: accepted; it is a button, so give it a 44px-tall hit area
  (visual stays 22px) and `aria-haspopup`.
- Segmented control in on-media menus = underline style: accepted (matches MUSIC).
- Idioma menu `Modo` row + Audio/Subtítulos groups + disabled reason: accepted.
- Server tag in menu rows (mono 10px, `brand-300` for virtual qualities): accepted.
- Trailer bar composition and `Abrir en YouTube` in the PiP slot: accepted; Fullscreen
  remains last where present.
- Floating cards: accepted, formalised as `card-float` in §7.


---

## 15. Round 2 decisions (SHELL, v4)

### 15.1 MiniPlayer anatomy — video kinds (episode, trailer, music in video mode)

Approved by the user as drawn in round 3 ("el del mini player estaba bien"). It is **not**
affected by the docked-bar rule of §15.6; the round-1 variant (controls overlaid on the
video) is withdrawn.

The video stays **clean**: no scrim, no buttons, no handles drawn on top of it. Everything
is in two rows under the video, inside the same card (`shell.html` FIG. 05).

```
┌─ card 320px (min 240 · max 560), 2px border-strong, radius 2px, shadow-lift ─┐
│  video 16:9 (clean; cursor: grab; double click = small/large)               │
├──────────────────────────────────────────────────────────────────────────────┤ progress 3px
│ ⠿  Title (Kode Mono 13px bold)                         [expand] [close]     │ row A (36px)
│    Subtitle (Nunito 12px neutral-300)                                        │
│ [prev] [play/pause] [next]   04:02 / 24:00                     [queue]  ◢   │ row B (36px buttons)
└──────────────────────────────────────────────────────────────────────────────┘
```
- Total height ≈ 269px at 320px width (180 video + 3 progress + 42 row A + 40 row B + borders).
- Buttons: `pm-bt` 36×36 desktop (44×44 on mobile bar), 20px icons, stroke 2, hover `white/10`.
- **Drag**: from the grip (24px, `grip-v`, `neutral-500`, `neutral-200` on hover) and from
  the video area; never from buttons. **Resize**: bottom-right corner handle (16px,
  `nwse-resize`, `neutral-500`, brighter on hover), keeps 16:9 of the video.
- **Progress**: 3px flush under the video; on hover 5px with a 12px thumb and a 12px hit
  area; interactive on desktop.
- **Hover**: grip and resize handle brighten, progress thickens; the video does not change.
- **Focus**: `focus-visible` ring on the focused button (inside, double ring) plus a 2px
  outline around the card; Alt+arrows move 16px, Alt+Shift+arrows jump to corner; `aria-live`
  announces the position.
- **Error**: a `veil` over the video only ("No se pudo reproducir" + "Reintentar" pill); the
  subtitle line reads "Cambiando de fuente…"; the controls below stay active. Never name a
  server.
- Music in video mode: same card; subtitle = artist · version. Switching back to audio
  morphs to the compact card.

**Audio-only and manga minis keep the compact one-row card** (FIG. 07): there is no video
to keep clean, so controls already sit beside the artwork. Consistency rules shared by all
mini variants: 320px width, 2px `border-strong`, grip strip (20px vertical `grip-v`, left),
3px progress line flush at the bottom, 36px buttons, close always last, expand = "Abrir en su
página" / "Continuar leyendo". Manga: cover 52×74 = current page, prev/next page. Audio: 64px
cover, pause, next, close. The manga mini wraps title above its four buttons.

Mobile bar (all kinds): full width, 56px, `bottom: 0 + safe-area-inset-bottom`, z-30, progress
3px on its top edge, thumbnail (video 64×36 · audio 40×40 · manga 32×44), title/subtitle,
buttons 44px. Gestures: swipe up = expand, drag to the bottom edge = close; both also exist as
buttons.

### 15.2 QueueColumn (side queue) — canonical, owned by SHELL

User decision: **on every page with a dock the queue is a right-hand column beside the
player**, exactly like `episode-watch-aside` today. Applies to episode, trailer, music (audio
and video) and the manga reader.

- Container: the real aside: `flex w-full flex-col gap-6 lg:w-[340px] lg:flex-none`; under
  `lg` it stacks below the player (same markup). Player column is `min-w-0 flex-1`.
- Order inside the column: (1) **"A continuación" card** (label `font-label` 10px uppercase
  `0.2em` neutral-400, 16:9 thumbnail with duration chip, `EP n` / `OP n` / `TRÁILER` label
  `font-label` 11px `0.18em` brand-300, title 15px semibold); (2) **COLA block**: heading row
  (`font-heading text-sm tracking-[0.18em]` + right label `9 ítems · 52 min`, bottom border
  `neutral-900`), controls row (shuffle, repeat — 36px, `aria-pressed` = brand-300 — then a
  "Fundido" plate label, a 4px slider and its value), context chip "Reproduciendo desde ·
  <context>", then three groups: **Reproduciendo**, **A continuación · n** (ghost "Vaciar"),
  **Historial · n** (ghost "Limpiar"), in that order; (3) footer: "Guardar como playlist"
  (secondary) and "Vaciar" (destructive), small.
- **Row** (`QueueRow`): same as the real episode row: `li > div.flex.items-center.gap-3.
  rounded-[2px].border.p-2`; grip 16px (visible on hover/focus/drag); thumbnail
  `h-[54px] w-24` (episode, trailer) or 54×54 (music, manga) with an 18px kind badge at the
  bottom-right; label `font-label text-[11px] tracking-[0.16em]` uppercase truncated
  (`EP 2 · 24 MIN`, `OP 1 · YOASOBI`, `TRÁILER · 01:32`, `MANGA · 24 PÁGINAS`); title
  `text-sm text-neutral-200` truncated. Current row: `border-neutral-700 bg-white/5`, label
  brand-300, 3px `brand-700` progress at the bottom of the thumbnail, equalizer at the right.
  Hover/focus: three 36px icon buttons (play next, add to playlist, remove) overlay the right
  edge on a `surface-raised` backing. History rows: 70% opacity with a replay button.
- **Music variant of the row (v12): `SongRow`, the search song card.** In a music context
  (music player's column, «A continuación», history, any track list) rows reuse the
  horizontal card of the search page, `src/domains/search/components/search-song-card/
  search-song-card.astro` (parts: `song-parts`, waveform `song-waveform.astro`). In a **mixed
  queue** (episodes + songs + manga) songs keep the generic row above; only a music-only list
  uses `SongRow`. Anatomy, rebuilt with the real tokens:
  - Row: `article.group/song grid min-w-0 grid-cols-[3.5rem_minmax(0,1fr)_auto]
    (sm: 4.75rem) items-center gap-3.5 (sm: gap-4) border border-border bg-surface-raised/40
    rounded-editorial p-3`.
  - Cover 56px (76px sm), `border border-border-strong rounded-editorial`, real cover art;
    the **square play stamp** (`SongPlay`, 32px, 36px sm, rounded-editorial) sits on its
    bottom-right corner with −6px (−8px sm) offset; it plays that queue item.
  - Line 1: `SongBadge` (OP 1 / ED 2) + title `font-heading text-sm font-bold` (15px sm,
    truncate) + `SongNowPlaying` indicator pushed right (hidden on phones).
  - Line 2: artist `text-on-surface-muted text-sm font-semibold` + mono meta `font-label
    11px tracking-[0.14em] uppercase text-on-surface-subtle` (anime · version).
  - Line 3 (hidden on phones unless playing): **waveform lane** (`SongWaveform`) that fills
    with progress + mono clock `11px tabular-nums` (`editorial-ink` while playing).
  - Right slot: in search it holds `SongStores`; **in the player it holds the queue
    actions** instead (drag handle, play next, remove; 36px icon buttons; a «⋮» sheet on
    phones). Store links are not shown inside the player.
  - States: hover/focus-within = `border-border-strong bg-surface-raised shadow-hard` and
    `translate(-2px,-2px)`; **playing row** = `border-editorial-accent
    bg-editorial-accent/10 shadow-hard` + same lift (`motion-reduce:transform-none`);
    unplayable = grayscale cover, `danger` chip, skipped (as the generic row); drag = elevated
    with `brand-400` border and the dashed placeholder.
  - **Compact fit** (340px column, 400px drawer, 358px mobile sheet): the 56px cover /
    32px stamp layout is used (the 76px layout needs ≥ 480px). Two lines (badge + title,
    artist + meta); the waveform lane + clock show only on the **playing** row; drag handle
    appears on hover/focus, play next and remove (32px) stay visible. Rows ≈ 76px (playing)
    / 64px (others). `shell.html` FIG. 28. Alt+↑/↓ reorder and `aria-live` apply unchanged.
- States: empty (ring icon + CTA), unplayable (grayscale thumb, strikethrough title, `danger`
  chip, skipped automatically, "Reintentar"/"Quitar"), drag (elevated row with `brand-400`
  border + dashed placeholder + auto-scroll), keyboard (Alt+↑/↓, ring, `aria-live`). See FIG.
  10–13.
- **One component, three containers**: `QueueList` is the list; containers are the side
  column (pages with a dock), the right **drawer** 400px non-modal z-40 (pages without a dock,
  opened from the mini; FIG. 21) and the mobile **bottom sheet** (opened from the mini bar).
  On pages with a dock the mini's queue button scrolls/focuses the column instead of opening
  the drawer.
- Manga reader: if the two-page spread needs the width, the column collapses to the same
  drawer container (opened by the control-bar queue button) and the column returns when the
  reader width ≥ page area + 340px. MANGA decides the exact breakpoint and records it.
- Copy: product UI is Spanish ("A continuación", "COLA", "Historial"); the real aside still
  has English strings ("Up next", "EPISODES") that should be translated when implemented.

### 15.3 Positions measured against the real layout

The real site has **no 80px side nav and no bottom nav**: only the sticky header (z-20), the
main area, the footer and the floating **Toolbar** (`absolute right-4 bottom-20 z-100`).
- Desktop mini default: bottom-right, `right: 16px; bottom: 16px`; clamp `top` to the sticky
  header height + 8px. Snap corners inset 16px; edges centred.
- Toolbar conflict: while the mini occupies the bottom-right corner the Toolbar lifts to
  `bottom: calc(16px + var(--player-mini-height) + 16px)` (CSS var set by the shell). Mobile:
  Toolbar `bottom: 56px + safe-area + 24px`. Toolbar's `z-100` must be re-assigned in code so
  modals (z-50) and toasts stay above or consistent (**verify**).
- Docked layer z-10, header z-20, mini z-30, drawers z-40, modal-root z-50, toasts z-70.

### 15.4 Server names are never shown

The audience never sees server names unless they open the **manual server choice
themselves**. Therefore: no server label in Preferences, QueueColumn rows, the mini
(including error states), menus (quality menu "server tag" from the VIDEO section is
dropped), toasts or aria text. Failover is silent ("Cambiando de fuente…" only). If a manual
choice exists it lives **only inside the episode player's settings** as an explicit
"Servidor" row (VIDEO owns it); Preferences has no such option.

### 15.5 Real-data conventions for mockups

"Real" = real **images and data** from the local database, **not** captured site pages.
Mockups are clean hand-built artboards: own CSS with the tokens from `tokens.css`, Kode Mono
+ Nunito Sans (embedded as data URIs), and the look of the real components (buttons, chips,
section headings, the episode aside rows) rebuilt by hand. A short hand-drawn hint of the
host page is allowed (breadcrumb, heading, anime hero, the queue column); no real header,
footer, ticker or toolbar. Images are small variants from `/media/...` embedded as base64
(episode thumbnails `?w=320`, banner `?w=800`, poster small, music covers `?w=160`, manga
covers small); keep each file under ~3 MB. Data: Sousou no Frieren (`malId 52991`): EP 1 "The
Journey's End", EP 2 "It Didn't Have to Be Magic...", OP "Yuusha" (YOASOBI), ED "Anytime
Anywhere" (milet), OP "Haru" (Yorushika), theme "bliss" (S1, no streams/artists = the real
unplayable example), Berserk and JoJo covers for manga. Desktop artboards are drawn at 1440
and mobile at 390, scaled down in the canvas.

### 15.6 Docked video player (v8): clean frame + editorial control block below

Applies to docked episode, trailer and music-video players, and to the manga reader as a
page-based variant (see "Manga reader" below). Not to the floating mini, audio mode (see
"Audio mode" below) or fullscreen. Mockups: `shell.html` FIG. 10, 22, 24, 25, 26.

Principle: the docked bar is **not** the fullscreen icon row moved down. It is a small
editorial block (reference `refs/docked-bar-reference.png`): one hero button, a protagonist
timeline, a metadata line, text tickets, few icons. No panel fill or border around it; it sits
on the page surface in the **player column** (never under the queue column), 14px under the
video (video keeps its own 2px radius). Everything uses existing tokens and the button
language: 2px borders, 2px radius, hard shadow only on the hero, accent ink `brand-300` for
text on dark, contrast ≥ 4.5:1 for text, ≥ 3:1 for outlines.

**Anatomy (top to bottom)**
1. **Timeline row** (`.a`, 56px tall, gap 16): `hero` · current time · timeline · total time.
   - **Hero play button**: 56×56 (mobile 48), square, fill `neutral-50`, icon `surface` 24px,
     2px border `neutral-50`, radius 2px, `shadow-hard` (4px 4px 0 brand-700). Icon = pause
     while playing, play while paused, spinner while buffering (button turns `surface-raised`
     with light spinner). Space/K toggles; focus ring §10 offset 2px.
   - **Times**: Kode Mono 13px; current `neutral-200`, total `neutral-300`; 44px min width,
     total right-aligned.
   - **Timeline** (hit area 32px, visible track 4px): track `neutral-700`, buffered
     `neutral-500`, played `brand-600`, thumb 16px circle `neutral-50`. While buffering the
     unplayed buffer region is striped (`neutral-500`/`neutral-700` 6px). Hover/drag shows a
     time ticket above the thumb (mono 11px, 2px `neutral-50` border, `surface` fill).
   - **Sections** (replaces the v7 brackets): the track is split into sections separated by
     **2px gaps** (episode: opening 0–01:36 as its own section + the body; trailer: a single
     section). No outlines, no labels. Each section keeps the 4px track vocabulary (unplayed
     `neutral-700`, buffered `neutral-500`, played `brand-600`); a skippable section (opening)
     has a faint `brand-300/30` base so it is recognisable without text. The section that
     contains the playhead is filled `brand-300` (accent) instead of `brand-600`. Hover grows
     the track to 6px. The metadata line (below) names the segment in text when inside it.
2. **Metadata line**: Kode Mono 12px, uppercase, tracking .2em, one line, space-between.
   Left = `S01 · E01 — TÍTULO` in `neutral-50`; right = muted `neutral-400` (next item
   «SIGUIENTE · E02 — …», or state: «EN PAUSA», «CARGANDO… · 1080P»); in `brand-300` for live
   context («APERTURA · SALTAR A 01:36»). Truncates with ellipsis on the right side.
3. **Ticket row** (margin-top 14, gap 10): text tickets for settings, then the quiet icon
   group pushed to the end (`margin-left:auto`).
   - **Ticket** (`tk2`): 36px tall, padding 0 12px, 2px `neutral-500` border, radius 2px,
     transparent fill, mono 11px uppercase tracking .16em. Format `[icon] LABEL value ▾`: a
     **16px Tabler icon** (stroke 1.75, `neutral-300`; `brand-300` when the ticket is open or
     active) then the label (`neutral-400`) and value (`neutral-50`). Hover border `neutral-50`.
     **Open** ticket: `brand-300` border and ink, fill `brand-950`. Order: `SUB · ES`
     (badge-cc / language), `CALIDAD 720P` (badge-hd), `MEJORA · NO | ANIME4K` (sparkles),
     `VEL 1×` (gauge). Other icons: VERSIÓN = versions, LETRA = microphone-2, COLA = playlist,
     FUNDIDO = transition, NORMALIZAR = volume; manga: idioma = language, dirección =
     arrows-autofit, ajuste = arrows-horizontal, zoom = zoom; trailer: info
     `YOUTUBE · 720P` = brand-youtube, `ABRIR EN YOUTUBE` = external-link. On mobile 390
     tickets drop the label and keep icon + value (or icon only where space is tight).
   - **MEJORA ticket** (v11): separate from CALIDAD. Off = «MEJORA · NO» (neutral border); on =
     «MEJORA · ANIME4K» (`brand-300` outline and ink). Menu (downward): `No` · *Ajuste rápido*
     (Ahorro, Equilibrado, Máxima calidad) · *Filtro* (Anime4K Ligero/Calidad, CAS, …) · one-line
     hint when the source is low resolution («Este vídeo llega en 720p; puedes mejorarlo en tu
     dispositivo.») · link «AJUSTES DE IMAGEN ›» → Preferencias > Imagen (FIG. 16). The CALIDAD
     menu only lists qualities (Auto, 1080p, 720p…). Unsupported device: ticket shows
     «MEJORA · NO» with the reason in the menu (§4).
   - **Quiet icons** (36px, 20px icons, `neutral-300`, hover `neutral-50` + `white/8`):
     previous, next, volume (opens a popover slider), separator, cast, PiP, queue,
     fullscreen (always last). Icons only here; nothing else in the bar is an icon button.
4. **Menus** open **downward** from the ticket that opened it, left-aligned to the ticket,
   8px gap, 2px `neutral-500` border, `surface-overlay` fill (flip upward only if there is no
   room; upward in fullscreen). Content per §5: SUB|HARDSUB|DUB underline row, Audio,
   Subtítulos groups; manual «Servidor» only under «Avanzado» (§15.4).

**Mobile 390**: same order, hero 48px, times 12px, metadata 10px / tracking .14em. Tickets
shown: `SUB · ES`, `VEL 1×`; then queue, «⋯» and fullscreen icons at 40px. «⋯» holds
CALIDAD, ANIME4K, cast, PiP, previous, next, volume. Bar sits under the edge-to-edge video.

**States** (FIG. 25): playing (pause icon); paused (play icon, time ticket on thumb, right
meta «EN PAUSA»); buffering (spinner hero, striped pending buffer, meta line «CARGANDO… · 1080P»; nothing drawn over the video except the spinner); inside a section (section filled `brand-300`, right meta
shows the jump target, skip ticket on the video).

**Over-video tickets** (same language, all transient; shown only on the docked video):
- **Skip ticket** (`tkv sk`): bottom-right, 36px, 2px **dashed** `neutral-50` border, fill
  `surface/60`, mono 12px uppercase tracking .16em: «OMITIR APERTURA →». Hides after 5s.
- **No status badges**: nothing like «AUTO · 1080P», «V1 · 720P · NCBD» or «EN VIVO» is drawn
  over the video, cover or page (v9). Status goes to the meta line / tickets of the bar.
- **Highlight, light** (`tkv hi`): `neutral-50` fill, `surface` text, 2px border, `shadow-hard-sm`
  — primary action on an overlay (Reproducir ya, Reintentar).
- **Highlight, brand** (`tkv bl`): `brand-700` fill, `brand-300` border, white text,
  `shadow-hard-sm` — resume prompt «CONTINUAR DESDE 04:02».
- **Next-episode card** (`nx`, replaces the large card): one small card, bottom-right, 300px
  wide and ≈106px tall on desktop, `surface/85` fill, 2px `neutral-500` border. Row 1: 96×54
  thumbnail whose bottom edge carries the **countdown as a 3px `brand-300` line**, next to the
  mono label «SIGUIENTE · EP. 2» (`brand-300`, 10px) and the title on one line with ellipsis.
  Row 2: primary light ticket «REPRODUCIR YA · 8 S» (the seconds live inside the ticket) + quiet
  «CANCELAR» text action. No duration line, no separate «Empieza en…» line, no autoplay toggle
  (that preference lives in Preferencias). Mobile 390: slim bar between the video and the
  control block: 64×36 thumbnail with the countdown line, label + title, «YA · 8 S» ticket, ✕.
- **Resume behaviour** (preference «Al volver a un episodio»): *Continuar donde lo dejé*
  (default): playback resumes at the saved time and only a small ghost ticket «DESDE EL INICIO»
  shows in a corner for ~5s (no card, no countdown). *Siempre desde el inicio*: nothing shown.
  *Preguntar*: compact ask card (`nx q`, 300px): one line «Retomar en 04:02?», primary ticket
  «CONTINUAR · 6 S», quiet «DESDE EL INICIO», thin countdown line along the bottom.
- **Ghost** (`tkv gh`): dashed `neutral-300`, `surface/60` fill — secondary (Cancelar, Desde el
  inicio). Subtitles stay a plain dark chip (not a ticket). Spinner centred.

**Kind differences**: *Trailer* tickets: `SUBS ▾`, `VEL 1×`, info ticket `YOUTUBE · 720P` (not a
menu, dashed outline), `ABRIR EN YOUTUBE ↗` ticket at the end; no hero change. *Music video*:
tickets `AUDIO | VIDEO` (segmented), `VERSIÓN`, `1080P`, `LETRA`; metadata line =
`ARTISTA — TÍTULO`, right = album/next track.

**Audio mode** (MUSIC): the bar keeps the same language without a video: hero 56px play, mono
times, thin timeline, metadata `ARTISTA — TÍTULO`, tickets `AUDIO | VIDEO`, `LETRA`, `COLA`.

**Manga reader** (MANGA): page-based variant of the same bar. Hero 56px is next page (arrow
follows RTL/LTR), Kode Mono counter `012 / 048` instead of times, the track is the chapter's
pages cut into unlabelled sections, metadata `CAP. 118 · ES · RTL`, tickets `ES`, `RTL`,
`ANCHO`, `100%`, dashed ghost `SIGUIENTE CAP. →`. Immersive mode keeps its minimal overlay.
Mockup: `manga.html`.

**Fullscreen / landscape (unchanged)**: compact icon row overlaying the picture with
`scrim-bottom`, `white/30` track, 3s auto-hide, menus upward (FIG. 23). Exiting returns the
editorial block below the video.

- Queue column stays beside the player (§15.2). Reduced motion: no fades; states switch instantly.

### 15.7 UI copy rule (mocked UI text)

Text a user sees in any mockup (empty states, errors, hints, tickets, toasts, menu items,
setting descriptions) is **plain product language**. Never show: API, endpoint, request,
response, HTTP codes, cache, cooldown or timers like «300 s», tokens, signed URLs, providers,
scrapers, sources («fuente»), servers (only the manual «Servidor» row under «Avanzado» of the
episode settings, §15.4), GPU API names (WebGPU / WebGL), requirement IDs («E14», «R8») or
dev jargon (SSR, CLS, snap, DOM). Examples: «Aún no tenemos la letra de «Anytime Anywhere»» +
Reintentar; «Reintentando…» instead of «Cambiando de fuente…»; «Tu navegador no puede usar la
tarjeta gráfica» instead of «no ofrece WebGPU ni WebGL2». Technical notes live only in captions
and developer annotations outside the mocked UI.

### 15.8 State backgrounds (loading, buffering, retrying, error)

No player state ever shows an empty black frame. The item's own artwork stays as the
background and a dark scrim keeps text readable: episode → episode thumbnail; trailer →
YouTube poster; music → theme cover or video still; manga → first page of the chapter or the
cover; mini → the episode (or item) thumbnail. Scrim: `linear-gradient(surface/62 → surface/80)`
(or flat `surface/70`), so message and actions keep ≥ 4.5:1 contrast over any picture. Spinner
and message sit on the scrim; actions stay as defined (primary ticket «Reintentar»). Applies to
docked (desktop and 390), mini and mobile bar thumbnails. Mockups: `shell.html` FIG. 07 (mini
error), FIG. 24 (loading, error), FIG. 25 (buffering).

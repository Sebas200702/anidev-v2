# Unified media player — architecture and requirements

Status: **proposal** (architecture approved 2026-12-12, nothing implemented yet).
Feature document: `odd/tasks/unified-media-player.md`.

One React player, persistent across every route (with a mini-player mode), that plays
anime episodes, music (audio and video), trailers and manga. It has a mixed play queue
with history, reordering, shuffle and crossfade, and it is built so a future "party
mode" (Spotify Jam style) only needs a backend and a transport.

---

## 0. Current state (2026-12-12, `origin/master` 27518706)

| Area              | What exists                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Gap                                                                                                                                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Anime episodes    | Video.js 10 (`@videojs/react` + `@videojs/hlsjs-video`) in `src/domains/anime/components/videojs-episode-player/`, mounted `client:only` in `src/pages/anime/[malId]/episode/[number].astro`. It has chapters + storyboard preview, AniSkip skip button, quality and subtitle menus, PiP, language menu (`language-menu.tsx`, `use-language-selection.ts`), source failover (`source-fallback.ts`, `use-source-fallback.ts`, `failure-reporter.ts`) and progress sync (`watch-progress-sync.tsx`) | Not persistent across routes. The page never passes `initialTime`, so resume from `watch_progress` is not wired. No keyboard map, no Cast, no subtitle styling, skip button never auto-hides. Legacy hls.js player `episode-player/EpisodePlayer.tsx` is unmounted |
| Music backend     | `GET /api/music/:id/sources` (stored first, else on-demand resolve), `GET /api/music/:id/lyrics?cut=` (synced/aligned lines with romaji/es/en), `GET /api/music/:id/preview` (try-before-play only), `POST /api/music/:id/play` (play log), playlists (`/api/user/playlists*`, `/api/playlists*`, for-you mixes). See `docs/specs/music-*.md`, `docs/specs/playlists.md`                                                                                                                          | No client player. Vanilla `new Audio()` singletons in `anime/components/anime-themes/script.ts` and `shared/components/quick-search/render/audio.ts`; audio stops on navigation                                                                                    |
| Trailers          | `trailerYoutubeId` / `trailerEmbedUrl` in DB; the gallery tile opens YouTube in a new tab                                                                                                                                                                                                                                                                                                                                                                                                         | No in-app playback                                                                                                                                                                                                                                                 |
| Manga             | Catalog only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | No reader, no page source                                                                                                                                                                                                                                          |
| Route persistence | `ClientRouter` in `base-layout.astro`; only `navigation-progress` uses `transition:persist`                                                                                                                                                                                                                                                                                                                                                                                                       | `<main id="layout-player-container">` is swapped on every navigation                                                                                                                                                                                               |
| Client state      | No zustand / stores / hooks directories yet (`@stores`, `@hooks` aliases reserved)                                                                                                                                                                                                                                                                                                                                                                                                                | —                                                                                                                                                                                                                                                                  |

This document absorbs task **T8** of `odd/tasks/music-player.md` ("persistent player
island + queue store + karaoke view"): the unified player is that island.

---

## 1. Principles

1. **Framework-free core.** Queue, commands, coordinator and engine contracts are plain
   TypeScript, testable without a DOM. React only renders.
2. **Lazy engines.** The initial shell stays small (zustand + core, target < 10 KB gz).
   Video.js/hls.js, the YouTube embed, pdf.js, the CBZ unzipper and the upscaling shaders
   load through `import()` only when an item needs them.
3. **One owner of media elements.** The persistent shell creates every `<video>` /
   `<audio>` / `<iframe>`. Pages never mount them; they only declare a _dock_ where the
   media should appear.
4. **State as a log of serializable commands.** Every queue or playback mutation is a
   `PlayerCommand` applied by a deterministic reducer, so party mode can ship the same
   command over the network.
5. **Minimal new dependencies.** `zustand` (~1 KB, mandated by AGENTS.md for global
   state). Lazy, per phase: `fflate` (CBZ, ~8 KB) and `pdfjs-dist` (only when a PDF is
   opened). Drag and drop, gestures, zoom and karaoke are hand-written with Pointer Events.

---

## 2. Architecture

```
┌──────────────────────────── base-layout.astro ────────────────────────────┐
│ <MediaShell client:idle transition:persist="media-shell" />               │
│   ├─ PlayerStore (zustand vanilla)   ◄── commands ── pages / vanilla scripts
│   ├─ Queue reducer (pure)                                                  │
│   ├─ PlaybackCoordinator ── activate / preload / crossfade ──► EngineHost │
│   │                                     ├─ EpisodeEngine    (lazy)        │
│   │                                     ├─ MusicEngine      (lazy, light) │
│   │                                     ├─ YouTubeEngine    (lazy)        │
│   │                                     └─ MangaEngine      (lazy)        │
│   ├─ Surfaces: FullSurface (in dock) | MiniPlayer | QueuePanel | Prefs    │
│   └─ Transport: LocalTransport (now) | PartyTransport (future WS)         │
└───────────────────────────────────────────────────────────────────────────┘
 Pages: <PlayerDock item={...} />  →  <div data-player-dock> + JSON item
```

### 2.1 Domain model

```ts
type MediaKind = 'episode' | 'music' | 'trailer' | 'manga'

interface MediaItemBase {
  uid: string // queue-instance id (crypto.randomUUID), not the resource id
  kind: MediaKind
  resourceId: string // `${kind}:${id}`, stable across clients (party)
  title: string
  subtitle?: string // anime title / artist
  artworkUrl?: string
  durationSeconds?: number
  transition: TransitionPolicy // { crossfadeSeconds, autoAdvance }
  context?: QueueContext // { kind: 'playlist' | 'mix' | 'anime' | 'search', id }
}
type MediaItem =
  | (MediaItemBase & { kind: 'episode'; payload: EpisodePayload }) // malId, episodeId, number
  | (MediaItemBase & { kind: 'music'; payload: MusicPayload }) // musicId, versionId?, mode 'audio' | 'video'
  | (MediaItemBase & { kind: 'trailer'; payload: TrailerPayload }) // youtubeId, startSeconds?
  | (MediaItemBase & { kind: 'manga'; payload: MangaPayload }) // source ref, chapterId, language
```

Payloads are serializable DTOs and **never carry signed URLs**: `/api/stream/...`
URLs expire. Each engine resolves its sources when it activates, through its domain's
endpoint. A queued or shared (party) item therefore never holds a stale URL.

Domains expose mappers to `MediaItem` (`@anime/mappers/episode-media-item`,
`@music/mappers/music-media-item`, …) so the player never imports domain internals.

### 2.2 Engine contract

```ts
interface MediaEngine<I extends MediaItem = MediaItem> {
  readonly kind: MediaKind
  readonly capabilities: EngineCapabilities // seek, rate, quality, captions, audioTracks, pip, cast, crossfade, temporal
  load(item: I, opts: { startAt?: number; signal: AbortSignal }): Promise<void>
  play(): Promise<void>
  pause(): void
  seek(seconds: number): void
  setVolume(volume: number): void
  setRate(rate: number): void
  getSnapshot(): EngineSnapshot // position, duration, buffered, status, quality, error
  subscribe(listener: (event: EngineEvent) => void): () => void // timeupdate | ended | error | ready | qualitychange
  preload?(item: I): Promise<void>
  fadeTo?(volume: number, durationMs: number): void
  attach(surface: HTMLElement): void
  destroy(): void
}
```

- **Temporal engines** (episode, music, trailer): position is seconds.
- **Paged engine** (manga): `temporal: false`. Position is the page index and duration the
  page count. `ended` fires past the last page. `autoAdvance` defaults to `false`, so the
  queue never jumps from a finished chapter without a user action.
- `EngineHost` keeps at most **two live instances** (current + next/outgoing) for
  crossfade and preload, and destroys the rest.

### 2.3 Queue (pure reducer)

```ts
interface QueueState {
  items: Record<string, MediaItem>
  order: string[] // user order (uids); fractional positions for party
  playOrder: string[] // = order, or a seeded permutation
  shuffle: { enabled: boolean; seed: number }
  repeat: 'off' | 'all' | 'one'
  cursor: number // index in playOrder
  history: string[] // played uids (cap 100), drives "previous"
  revision: number // incremented per applied command (party)
}
```

Commands (`PlayerCommand`, discriminated union, all serializable):

- Queue editing: `enqueue`, `enqueueMany` (playlist / mix / season), `playNext`, `playNow`,
  `remove`, `move { uid, toIndex }`, `clear`.
- Navigation: `next`, `previous` (past 3 s it restarts the item, otherwise it pops
  `history`), `jumpTo`.
- Modes: `setShuffle`, `setRepeat`, `restoreHistory`.

Rules:

- **Deterministic shuffle**: Fisher-Yates over a seeded PRNG (mulberry32). The current item
  stays at the head. The same seed gives the same order on every client (party).
- Turning shuffle off returns to `order` at the current item.
- Reordering while shuffled edits `playOrder` after the cursor, not `order`.
- History is separate from order, so "previous" behaves the same in linear and shuffle.

### 2.4 Coordinator

Listens to the queue and to engine events:

- **Activation**: on `currentUid` change it resolves the engine (`engineRegistry[kind]()`
  is a lazy `import()`), calls `load(item, { startAt })` with `startAt` from saved progress,
  then `play`.
- **Preload**: when `remaining < max(crossfade + 10 s, 20 s)` it calls `preload(next)`.
- **Crossfade**: when `remaining <= crossfadeSeconds` and both items have
  `capabilities.crossfade`, it starts the next item in the second instance and runs inverse
  volume ramps. Audio uses a `GainNode` with `linearRampToValueAtTime`; video uses volume
  plus surface opacity. Otherwise it cuts directly.
- **Default transition policies**:
  - Music → music: user crossfade preference (0–12 s).
  - Episode → episode: no crossfade. A "Next episode in N s" overlay; an Ending segment that
    runs to the end is skipped.
  - Trailer: no crossfade.
  - Manga: no auto-advance.
- **Errors**: source failover stays inside the episode engine (existing `source-fallback`).
  The coordinator only sees a fatal `error`, marks the item and advances (or pauses, per
  preference). A music item whose `/sources` answers `sources: []` is marked unplayable and
  skipped.
- **Media Session API**: title, artwork and `play / pause / previoustrack / nexttrack /
  seekto` handlers wired to commands. This gives media keys, lock screen and headset controls.
- **Play log**: when a music item starts playing, `POST /api/music/:id/play` once
  (`sendBeacon`-compatible; the server dedupes 60 s).

### 2.5 Store and command API

- `playerStore = createStore<PlayerState>()` from `zustand/vanilla`, plus the
  `usePlayerStore(selector)` hook for React.
- `PlayerState = { queue: QueueState; playback: PlaybackState; ui: UiState; prefs: PlayerPrefs }`.
- Single public API: `dispatch(command)` → `transport.send(command)`. `LocalTransport`
  applies immediately; `PartyTransport` (future) sends it to the server and applies the
  confirmed echo.
- Vanilla scripts (`data-theme-play` buttons, quick-search) import `@player/commands` and
  dispatch `playNow` / `enqueue`. The `new Audio()` singletons go away.
- **Local persistence**: `prefs` (volume, crossfade, quality, subtitle style, filters,
  shortcuts, mini-player position) and a queue snapshot without URLs, in `localStorage`
  behind try/catch. A reload restores the queue paused.
- **Episode progress**: the existing tracker (`createProgressTracker`,
  `episode-player/watch-progress.ts`) becomes a service of the episode engine, with a
  `localStorage` fallback for anonymous users and `sendBeacon` on `pagehide` (the POST
  alias already exists). Conflict rules follow `docs/specs/watch/progress-sync/spec.md`.

### 2.6 Route persistence: shell + dock

- `base-layout.astro`: `<MediaShell client:idle transition:persist="media-shell" />`,
  outside `<main>`.
- The shell owns one **visual layer** that holds the engines' surfaces. Media elements
  are **never re-parented** in the DOM: changing an element's parent
  (`appendChild` / portal) can pause it or reset its decoder.
- Pages render `<PlayerDock item={...} />`. It is a presentational Astro component that
  emits `<div data-player-dock class="aspect-video">` with the item as
  `<script type="application/json">` and an SSR poster, so there is no CLS and a good LCP.
- On `astro:page-load` the shell looks for a dock:
  - **Dock for the current item** → FLIP to _docked_, without reloading media.
  - **Dock for another item while something is playing** → the dock shows its poster and
    "Play here". The current item keeps playing in the mini-player until the user clicks.
  - **Dock and nothing playing** → load the dock's item (autoplay per preference).
  - **No dock** and something playing → _mini_ mode.
  - `astro:before-swap` freezes the layer's rect to avoid jumps.
- **Moving on screen is free.** "Not moving in the DOM" only means the parent node never
  changes. The layer moves with `transform: translate(x, y)` + `width/height`. It is the same
  element docked, mini or dragged: GPU-composited, with no audio or video interruption.
- **Movable mini-player**:
  - Free drag with Pointer Events (`setPointerCapture`). While dragging, only `transform`
    updates in rAF, with no React re-render.
  - On release: optional snap (`miniSnap: 'corners' | 'edges' | 'free'`), short inertia and
    a clamp to the viewport that respects `safe-area-inset`, the header and the bottom nav.
  - Resizable from a corner handle, keeping the media aspect ratio, with min/max sizes.
    Double click toggles small/large.
  - Position and size are stored in `prefs` as viewport percentages, so they survive
    resize, rotation and reloads.
  - Keyboard alternative: Alt+arrows move 16 px and Alt+Shift+arrows jump to a corner, with
    an aria-label that announces the position.
  - Mobile: drag to the bottom edge to close, swipe up to expand to the item's route.
  - Optional "float on scroll" (YouTube style): when the dock leaves the viewport
    (`IntersectionObserver`), the layer becomes mini at the saved position. It returns to the
    dock with a FLIP animation.
- **Progressive enhancement**: `Element.prototype.moveBefore` (Chromium 133+) moves nodes
  without losing media state. It is a future option for re-parenting into the real dock
  (natural tab order). The overlay layer stays the baseline.
- Fullscreen is requested on the shell container, so our controls stay visible.
- Manga in mini mode shows only the cover and current page. The full reader needs a dock
  (reading route).
- Layering: docked layer below the sticky header and `#modal-root`; mini above content,
  below modals and toasts.

### 2.7 Transport and party mode (prepared now, backend later)

Ready now:

- Serializable commands with `{ id, actorId, issuedAt, baseRevision }`.
- A per-item `uid` plus a stable `resourceId`.
- Seeded shuffle.
- `QueueTransport { send(command); onRemote(callback) }`.
- `PlaybackState = { uid, status, positionAt: { position, wallClock }, rate }`. Position
  can be derived on any clock, with no `timeupdate` streaming.

Future backend:

- WebSocket with an authoritative server that applies the same reducer and rebroadcasts
  with `revision`.
- NTP-style clock sync (offset, RTT).
- Drift correction per engine: seek when drift > 0.5 s, otherwise `playbackRate` ±3 %.
- Host / DJ / listener roles with per-command permissions.
- Each client resolves its own signed URLs (which is why payloads carry none).

### 2.8 Functional diagrams

#### A. Components and data flow

```mermaid
flowchart TB
  subgraph Pages["Astro pages (swapped on navigation)"]
    Dock["PlayerDock<br/>(episode / music / manga)"]
    Launch["Launchers data-player-launch<br/>(anime-themes, quick-search, trailers, playlists)"]
  end

  subgraph Shell["MediaShell — transition:persist (lives on every route)"]
    Cmd["commands.dispatch()"]
    Transport{"Transport"}
    Local["LocalTransport"]
    Party["PartyTransport<br/>(future WS)"]
    Store[("PlayerStore zustand<br/>queue · playback · ui · prefs")]
    Queue["Queue reducer<br/>order · playOrder(seed) · history · repeat"]
    Coord["PlaybackCoordinator<br/>activate · preload · crossfade · errors"]
    Registry["EngineRegistry<br/>lazy import() per kind"]
    MS["Media Session API"]
    Persist["Persistence<br/>localStorage (prefs + queue)"]

    subgraph Host["EngineHost (max 2 instances)"]
      EP["EpisodeEngine<br/>Video.js 10 + hls.js"]
      AU["MusicEngine<br/>audio/video + GainNode"]
      YT["YouTubeEngine<br/>nocookie iframe + postMessage"]
      MG["MangaEngine<br/>paged"]
    end

    Filters["Filter pipeline (opt-in)<br/>deblock→deband→upscale→sharpen"]
    Layer["Single visual layer<br/>transform/size (no re-parent)"]

    subgraph UI["Surfaces"]
      Full["FullSurface (in dock)"]
      Mini["Draggable MiniPlayer"]
      QP["QueuePanel"]
      Prefs["PlayerPrefs"]
    end
  end

  subgraph Backend["Backend"]
    Stream["/api/stream (signed)<br/>+ quality normalization"]
    Skip["/skip-times (AniSkip)"]
    Prog["/api/user/watch-progress"]
    MusicAPI["/api/music/:id/sources · /play<br/>/media/music/:id/audio|video"]
    Lyr["/api/music/:id/lyrics?cut="]
    PL["/api/playlists · for-you mixes"]
    MSrc["MangaSource<br/>fixture · server sources"]
  end

  Dock -- "astro:page-load reads item" --> Cmd
  Launch --> Cmd
  QP --> Cmd
  Mini --> Cmd
  Full --> Cmd
  Cmd --> Transport
  Transport --> Local --> Queue
  Transport -.-> Party -.-> Queue
  Queue --> Store
  Store --> Coord
  Coord --> Registry --> Host
  Host -- "events: time/ended/error" --> Coord
  Coord --> Store
  Store --> UI
  Store <--> Persist
  Coord --> MS
  EP --> Filters --> Layer
  AU --> Layer
  YT --> Layer
  MG --> Layer
  Layer --> Full
  Layer --> Mini
  EP --> Stream
  EP --> Skip
  EP --> Prog
  AU --> MusicAPI
  AU --> Lyr
  QP --> PL
  MG --> MSrc
```

#### B. Visual layer modes

```mermaid
stateDiagram-v2
  [*] --> Hidden
  Hidden --> Docked: page with dock + play
  Hidden --> Mini: play from a launcher (no dock)
  Docked --> Mini: navigate to a route without dock
  Docked --> Floating: dock leaves the viewport
  Floating --> Docked: dock visible again
  Mini --> Docked: route with the item's dock / expand
  Docked --> Fullscreen: F / button
  Fullscreen --> Docked: Esc
  Mini --> Mini: drag / resize (transform)
  Mini --> Hidden: close (queue kept)
  Docked --> PiP: P / button
  PiP --> Docked: close PiP
```

#### C. Navigating while something plays

```mermaid
sequenceDiagram
  participant U as User
  participant R as ClientRouter
  participant S as MediaShell
  participant C as Coordinator
  U->>R: click a link
  R->>S: astro:before-swap
  S->>S: freeze layer rect
  R->>R: swap <main> (shell persists)
  R->>S: astro:page-load
  S->>S: look for [data-player-dock]
  alt no dock
    S->>S: Mini mode (saved position)
  else dock of the same item
    S->>S: FLIP to Docked (no media reload)
  else dock of another item
    S->>S: dock shows poster + "Play here"
    Note over S: current item keeps playing in Mini
    U->>S: click play in the dock
    S->>C: dispatch(playNow)
  end
```

#### D. End of item: preload and crossfade

```mermaid
sequenceDiagram
  participant A as Engine A (current)
  participant C as Coordinator
  participant Q as Queue
  participant B as Engine B (next)
  A->>C: timeupdate (remaining < lead)
  C->>Q: peekNext()
  C->>B: preload(next) — resolve fresh URLs
  A->>C: remaining <= crossfadeSeconds
  alt both support crossfade
    C->>B: play() at volume 0
    C->>A: fadeTo(0, ms)
    C->>B: fadeTo(1, ms)
  else direct cut / manga
    A->>C: ended
    C->>B: play()
  end
  C->>Q: dispatch(next) → history.push(A)
  C->>A: destroy()
```

#### E. Party mode (future)

```mermaid
sequenceDiagram
  participant G as Guest client
  participant H as Room server (authoritative)
  participant O as Other clients
  G->>H: PlayerCommand {id, actorId, baseRevision}
  H->>H: role permissions + same queue reducer
  H-->>G: confirmed command + revision
  H-->>O: confirmed command + revision
  Note over G,O: each client resolves its own signed URLs
  H-->>O: playback {uid, position, wallClock, rate}
  O->>O: clock offset → drift >0.5s seek / <0.5s rate ±3%
```

---

## 3. Engines — requirements per kind

### 3.1 EpisodeEngine (anime)

Base: the current Video.js 10 player, restructured as an engine plus shell UI. Reused as
is: `chapter-time-slider.tsx`, `use-episode-chapters-src.ts`, `chapters-vtt.ts`,
`skip-segment-*`, `subtitle-*`, `language-*`, `use-language-selection.ts`,
`source-fallback.ts`, `use-source-fallback.ts`, `failure-reporter.ts`,
`watch-progress-sync.tsx`. The legacy hls.js player (`episode-player/EpisodePlayer.tsx`)
is deleted after its still-used helpers move into the engine's utils.

| #   | Requirement                                                            | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | Quality selector (Auto + manifest levels) with a persistent preference | Menu exists (`useQualityOptions`). Store `prefs.video.quality = { mode: 'auto' \| 'max' \| 'fixed', height? }`, never a level index (it changes per source). On every source load: `auto` → hls.js ABR; `max` → highest level; `fixed` → same height, else nearest below (above if none). Re-applied after failover, language change and next episode. Optional: separate preference under `navigator.connection.saveData`, and cap at element height × DPR in mini mode |
| E2  | Force qualities on sources that do not document them                   | See §3.1.1. HLS has no "quality parameter": qualities exist only if the master playlist lists them                                                                                                                                                                                                                                                                                                                                                                       |
| E3  | Playback mode SUB / DUB / HARDSUB                                      | Existing language menu; extend from `EpisodePlaybackSource.subtitleType` / `audioLanguage`                                                                                                                                                                                                                                                                                                                                                                               |
| E4  | Language selector combinable with E3                                   | Matrix audio language × soft subtitle track or hardsub language. Unavailable combinations are disabled with a reason. Per-anime preference                                                                                                                                                                                                                                                                                                                               |
| E5  | Automatic server failover                                              | **Exists** (`source-fallback`). Requirement: keep it working inside the engine, keep position across the switch, and keep it silent (loading state only; see the "servers are invisible" rule in §3.1.1)                                                                                                                                                                                                                                                                 |
| E6  | Skip Opening / Ending / Recap button that **hides after 5 s**          | Reappears on pointer move or tap while still inside the segment. Optional auto-skip preference                                                                                                                                                                                                                                                                                                                                                                           |
| E7  | Playback speed 0.25–2×                                                 | Pitch preserved (browser default)                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| E8  | Picture-in-Picture                                                     | Native. **Document PiP** (`documentPictureInPicture`, Chromium) as an enhancement for custom controls inside PiP                                                                                                                                                                                                                                                                                                                                                         |
| E9  | Chromecast / TV                                                        | 1) **Remote Playback API** (`video.remote.prompt()`), zero dependencies. 2) Cast SDK (`gstatic`, already in CSP), lazy-loaded on click; needs absolute reachable URLs and CORS on `/api/stream` for the receiver. AirPlay via `webkitShowPlaybackTargetPicker`                                                                                                                                                                                                           |
| E10 | Preview while scrubbing the timeline                                   | Exists through the storyboard `thumbnailsSrc`. Requirement: produce or obtain storyboards; without one, fall back to a hidden low-quality `<video>` seeking lazily (throttled)                                                                                                                                                                                                                                                                                           |
| E11 | Subtitle style customization                                           | Font, size, color, background/opacity, outline, vertical position. `::cue` covers the basics; a custom `VTTCue` renderer over an overlay gives reliable position and background                                                                                                                                                                                                                                                                                          |
| E12 | Keyboard shortcuts                                                     | Space/K, J/L ±10 s, ←/→ ±5 s, ↑/↓ volume, M, F, P (PiP), C (subtitles), `<`/`>` speed, 0–9 jump %, N / Shift+N next / previous, S skip segment. Only when the player or the active shell has focus; never inside inputs. Configurable map                                                                                                                                                                                                                                |
| E13 | Real resume                                                            | Pass `initialTime` from `watch_progress` (the page does not today) plus a local fallback for anonymous users. Preference `prefs.video.resume = 'auto'                                                                                                                                                                                                                                                                                                                    | 'start' | 'ask'`(default`auto`: resume with a short-lived "Desde el inicio" ticket; `start`: always from 0; `ask`: compact resume card) |
| E14 | Next episode                                                           | Countdown overlay and optional auto-enqueue of the next episode                                                                                                                                                                                                                                                                                                                                                                                                          |
| E15 | Opt-in upscaling                                                       | See §4                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

#### 3.1.1 Quality normalization (backend, streaming playlist rewriter)

In HLS the master playlist defines quality (`#EXT-X-STREAM-INF` with `BANDWIDTH` /
`RESOLUTION`). hls.js performs ABR ("auto") and manual selection over those variants; there
is no per-URL quality parameter. When resolving each source, the backend classifies and
normalizes it:

| Case                                                  | Detection                                           | Action                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Player result                        |
| ----------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| A. Multi-variant master                               | ≥ 2 `EXT-X-STREAM-INF`                              | Pass through (the rewriter already signs URLs)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Auto + manual                        |
| B. Master without `RESOLUTION`                        | Attribute missing                                   | Infer height from the path (`/720/`, `_1080p`) or `BANDWIDTH`; otherwise the client labels lazily from the level's `videoHeight`                                                                                                                                                                                                                                                                                                                                                                                                                             | Auto + labelled manual               |
| C. Single variant with predictable siblings           | Direct media playlist or 1-variant master           | **Variant probe**: per-provider patterns → HEAD on up to 4 candidate URLs (short timeout) → on `200` + `mpegurl`, synthesize a master with `RESOLUTION` from the pattern and `BANDWIDTH` scaled from the declared bandwidth of the known variant by the height ratio (a per-height table when none is declared); never segment size / duration. Cache the probe result in Dragonfly per source (long TTL when siblings exist, short when none; nothing when a probe was inconclusive); the first request is served untouched while the probe warms the cache | Auto + manual                        |
| D. Several single-quality sources (different servers) | Different `quality` per source, same audio/subtitle | **Do not** merge into one master: segments and keyframes are not aligned, so ABR would glitch. The engine exposes "virtual qualities" = alternative sources; picking one switches source keeping `currentTime`                                                                                                                                                                                                                                                                                                                                               | Manual; auto only inside each source |
| E. Single quality, no alternatives                    | None of the above                                   | Show the single quality and offer upscaling (§4). Server transcoding (ffmpeg) **rejected**: CPU cost per stream                                                                                                                                                                                                                                                                                                                                                                                                                                              | Native + upscale                     |

- The client merges A–D into one menu: real HLS levels plus virtual qualities from
  compatible sources (same `audioLanguage` and `subtitleType`), shown as plain heights
  with no server label: the engine switches source silently.
- **Servers are invisible to the user** (decision 2026-12-12). Automatic failover (E5) shows
  only the normal loading state; when every source fails the user sees one generic error
  with "Reintentar", never server names, counts or error codes. A manual server choice
  exists only as an explicit option the user opens on purpose inside the player settings.
- The E1 preference resolves against that merged list.
- `src/domains/streaming/**` and `/api/stream/*` belong to the playback sessions
  (`odd/tasks/playback-resilience.md`, `silent-playback.md`): coordinate before editing.

### 3.2 MusicEngine (audio and video)

Consumes the existing music backend (`docs/specs/music-sources.md`, `music-lyrics.md`,
`music-previews.md`, `music-plays.md`, `playlists.md`).

| #   | Requirement                                      | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | Switch **audio ↔ video** without losing position | Audio `<audio>`, video `<video>`, from `GET /api/music/:id/sources` (stored first, else resolved on demand; `[]` → unplayable, skip). On switch, transfer `currentTime` and start the new element after `canplay` (150 ms micro-crossfade)                                                                                                                                                                                                                |
| M2  | Video resolution                                 | Resolutions come per version from `/sources`; switching keeps position                                                                                                                                                                                                                                                                                                                                                                                    |
| M3  | Theme versions (v1 / v2 …)                       | Selector from the versions in `/sources`                                                                                                                                                                                                                                                                                                                                                                                                                  |
| M4  | **HLS for music**                                | **Rejected for now**: Range requests already give seeking and progressive streaming, and resolutions already exist as files. HLS needs an ffmpeg pipeline plus storage (MinIO) for no proportional gain. Revisit only for files > 50 MB or measured buffering problems                                                                                                                                                                                    |
| M5  | Karaoke lyrics                                   | Backend **exists**: `GET /api/music/:id/lyrics?cut=<cut_key>` → lines `{ timeMs?, text, romaji?, es?, en?, translation? }`, `synced`, `aligned`, `cutStatus`. Client: active line by binary search over rAF time, per-line progress fill (linear interpolation), toggles for original / romaji / ES / EN, user offset. `synced: false` → plain text, no karaoke. `cutStatus: 'pending'` → show raw lines and re-request later (alignment worker is async) |
| M6  | Music → music crossfade                          | `MediaElementAudioSourceNode` → `GainNode` → destination. Same-origin proxy, so no CORS issue. One `AudioContext`, created after the first user gesture                                                                                                                                                                                                                                                                                                   |
| M7  | Play log                                         | `POST /api/music/:id/play` once per start (`source: 'full'`); previews log `source: 'preview'`                                                                                                                                                                                                                                                                                                                                                            |
| M8  | Previews are try-before-play                     | `GET /api/music/:id/preview` plays in search and the song page through the MusicEngine in a transient "preview" slot. **Never enqueued** as the track's source (`music-previews.md`)                                                                                                                                                                                                                                                                      |
| M9  | Playlists and mixes feed the queue               | "Play" on a playlist / for-you mix → `enqueueMany` with `context: { kind: 'playlist' \| 'mix', id }`. "Add to playlist" from the queue panel and mini-player through the existing `/api/user/playlists*` routes. "Save queue as playlist" as an enhancement                                                                                                                                                                                               |
| M10 | Loudness normalization (enhancement)             | Measure RMS on first play, store gain per track in `localStorage`; optional `DynamicsCompressorNode` "night mode"                                                                                                                                                                                                                                                                                                                                         |
| M11 | Gapless (enhancement)                            | Preload + scheduled start on `ended` when crossfade = 0                                                                                                                                                                                                                                                                                                                                                                                                   |
| M12 | Sleep timer, A-B loop (enhancement)              | Coordinator commands                                                                                                                                                                                                                                                                                                                                                                                                                                      |

### 3.3 YouTubeEngine (trailers)

Goal: the same experience as Vidstack's YouTube provider — a YouTube ID or link plays
inside our UI.

- **Technical constraint**: YouTube video cannot play in our own `<video>`. Extracting
  googlevideo streams breaks the ToS and is fragile (also decided for music in
  `music-player.md` S2). Vidstack did not do it either: it embedded the iframe and hid it
  under its UI. Same approach here.
- **Mechanics (as Vidstack)**:
  - `<iframe src="https://www.youtube-nocookie.com/embed/{id}?enablejsapi=1&controls=0&disablekb=1&rel=0&iv_load_policy=3&playsinline=1&origin={APP_BASE_URL}">`
    inside the shell surface with `pointer-events: none`. Our control layer receives every
    click and gesture.
  - Control through **direct `postMessage`**
    (`{ event: 'command', func: 'playVideo' | 'pauseVideo' | 'seekTo' | 'setVolume' | 'mute' | 'setPlaybackRate', args }`).
    State comes from `onReady` / `infoDelivery` / `onStateChange` messages (currentTime,
    duration, playerState, playbackRate, availablePlaybackRates, volume). **`iframe_api` is
    not loaded**: no external script and no CSP change (`frame-src` already allows nocookie).
  - Every message is checked: `event.origin === 'https://www.youtube-nocookie.com'` and
    `event.source === iframe.contentWindow`.
  - The adapter implements `MediaEngine` and emits the same events as the episode engine,
    so queue, UI, mini-player and shortcuts work unchanged.
  - **Our own poster on top** (`i.ytimg.com/vi/{id}/maxresdefault.jpg`, fallback
    `hqdefault`) before the first play, while paused and at the end. It hides YouTube's
    title, logo and "more videos" panel, as Vidstack does.
- **Zero cookies before the click**: the iframe is created on first play (poster facade);
  no request reaches YouTube before that.
- **Arbitrary links**: `parseYouTubeRef(url)` accepts `youtu.be/…`, `watch?v=`, `shorts/`,
  `embed/` and `t=` / `start=`, so any YouTube link can be enqueued, not only catalog
  trailers (`trailerYoutubeId`).
- **Check at implementation time** (context7): whether Video.js 10 ships a YouTube media
  element (e.g. media-chrome's `youtube-video-element`). If it exists and is light, wrap it;
  otherwise an own adapter (~150 lines).

| #   | Requirement                         | Feasibility                                                                                                                                                                         |
| --- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | Play / pause / seek / volume / mute | ✅ API                                                                                                                                                                              |
| T2  | Speed                               | ✅ `setPlaybackRate`, `getAvailablePlaybackRates`                                                                                                                                   |
| T3  | Subtitles                           | ⚠️ Partial: the `captions` module (`setOption('captions', 'track', { languageCode })`) is not officially documented; on/off and language when available. YouTube controls the style |
| T4  | Resolution                          | ❌ `setPlaybackQuality` is a no-op since 2019. Show the current quality as information only                                                                                         |
| T5  | Own PiP / Cast                      | ❌ Not reachable inside the iframe. Offer "Open in YouTube"                                                                                                                         |
| T6  | Timeline thumbnails                 | ❌ Plain bar                                                                                                                                                                        |
| T7  | Crossfade                           | Volume only (`setVolume`), ramped by interval                                                                                                                                       |

### 3.4 MangaEngine (reader)

Abstract source, ready for a future backend:

```ts
interface MangaSource {
  id: string
  listLanguages(chapterRef: ChapterRef): Promise<string[]>
  getPages(chapterRef: ChapterRef, language: string): Promise<MangaPage[]> // { index, url | blob, width?, height? }
}
```

Implementations:

- `ApiMangaSource` (primary): the server manga sources merged on `master` (PR #231, `odd/tasks/manga-sources.md`).
  - `GET /api/manga/:malId/chapters?lang=` returns `{ chapters: [{ id, number, language, title, pageCount, providers }], languages: [{ language, count }], pending }`. `pending` means silent hydration is still running; the reader polls quietly, with no spinner.
  - `GET /api/manga/:malId/chapters/:chapterId/pages` returns `{ chapter: { id, number, language }, provider, pages: [{ index, url }] }`. Page URLs are signed same-origin `/api/manga/image/:token` (6 h TTL, Dragonfly image cache, retry and proxy pool on the server), so `MangaPage.url` is resolved on activation and never stored in the queue (same rule as signed stream URLs).
  - Empty `pages` means "nothing to read right now", never an error: the reader shows a quiet hint and the chapter navigation. Provider names are never shown, the same rule as video servers.
  - Languages are BCP-47 (`en`, `es`, `es-419`, `pt-BR`, `fr`, `it`, `id`). `listLanguages` maps to the `languages` summary; switching language looks up the chapter with the same `number` in the other language and keeps the page index.
  - Client image retry already exists in `src/domains/manga/components/manga-reader/image-retry.ts`; the engine reuses it. The current minimal reader page (`src/pages/manga/[malId]/chapter/[chapterId].astro`) becomes the reader's dock route.
- `FixtureMangaSource`: test chapters (dev-only fixtures) for unit tests and the showcase.
- No user uploads (decision 2026-12-12): users never open or upload files. Chapters always come from the server-side manga sources; the reader only renders the formats those sources deliver (today: images).

| #   | Requirement        | Notes                                                                                                                                                           |
| --- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | Image formats      | jpg / png / webp / avif / gif natively via `<img decoding="async">`; detect AVIF support                                                                        |
| R2  | **CBZ / ZIP**      | Only if a source delivers archives: lazy `fflate` (natural order)                                                                                               |
| R3  | **PDF**            | Only if a source delivers PDF: lazy `pdfjs-dist`, worker same-origin / `blob:` (CSP `worker-src` already allows). Per-page canvas render scaled by DPR and zoom |
| R4  | Reading modes      | Single page, double page (spread with wide-page detection), continuous vertical (webtoon), horizontal scroll                                                    |
| R5  | Direction          | RTL (manga) / LTR (comic) / vertical. Default from `manga.type` (manhwa → vertical, manga → RTL)                                                                |
| R6  | Page animation     | None / slide / fade / CSS curl (3D transform). Respects `prefers-reduced-motion`                                                                                |
| R7  | Zoom               | Pinch, double tap, Ctrl+wheel, fit width / height / original. Pan with Pointer Events + transform (no library)                                                  |
| R8  | Image enhancement  | Reuses §4 on still images (Anime4K / FSR single pass, cached per page). Opt-in                                                                                  |
| R9  | Multiple languages | Per-chapter language selector from `listLanguages`. Switching keeps the page index                                                                              |
| R10 | Preload            | N pages ahead, 1 behind; `IntersectionObserver` in scroll mode; release blobs / canvases outside the window                                                     |
| R11 | Progress           | Page per chapter. Local now; `manga_read_progress` table when a backend exists                                                                                  |
| R12 | Navigation         | ←/→ (direction-aware), Space, left / center / right tap zones, page bar with thumbnails                                                                         |
| R13 | Visual settings    | Background (black / white / sepia), margin crop, brightness, night filter                                                                                       |

---

## 4. Image enhancement pipeline (opt-in)

A `filters/` module that the episode engine (and the reader) attach:

`<video>` → Deblock / Denoise → Deband (+ dither) → Upscaler → Sharpen → `<canvas>`

- **Backends**: WebGPU preferred, WebGL2 fallback. Without support, the options are shown
  disabled with the reason. Needs CORS on the source: `/api/stream` is same-origin and the
  `<video>` already uses `crossOrigin="anonymous"`.
- **Upscalers**: Off (default) / CAS / FSR 1.0 (EASU + RCAS) / Anime4K Light / Anime4K
  Quality / Real-CUGAN (experimental, ONNX).
- **Cleanup**:
  - Deblock and spatial denoise (Off / Soft / Medium / Strong) remove compression blocks and
    mosquito noise around lines.
  - Temporal denoise: toggle, with a ghosting warning.
  - Deband (Off / Soft / Medium / Strong) smooths gradient banding with a final dither.
- **Order rationale**: clean before scaling (the upscaler amplifies artifacts), dither
  after debanding, sharpen last on the clean image.
- **Output resolution**: Auto / 720p / 1080p / 1440p / 4K.
- **Presets**: Saver / Balanced / Max quality / Custom.
- **Render**: `requestVideoFrameCallback`, one pass per video frame (24/s for anime).
- **Frame interpolation is out of scope**: it invents frames the animators never drew and
  breaks animation on twos.
- **Safety**: optional frame-time overlay; warning on dropped frames; auto-disable only if
  the user allows it. Anime4K Restore disables our own denoise to avoid double filtering.
- **Compatibility**:
  - PiP with a canvas: `canvas.captureStream()` → hidden `<video>`.
  - Subtitles in a DOM overlay (fits E11).
  - Filters turn off during Cast / Remote Playback.

---

## 5. Shell UI

- **FullSurface** (docked): per-engine controls (`components/surfaces/{episode,music,trailer,manga}`)
  composed from shared primitives (Video.js 10 `TimeSlider` / `Menu` where they fit;
  `@tabler/icons-react` is already installed).
- **MiniPlayer**: artwork or video, title, play / pause, next, progress, close, expand.
  Draggable (§2.6). On mobile, a bottom bar like a music app.
- **QueuePanel** (drawer):
  - Mixed list with a per-kind icon: "Now playing", "Up next", "History".
  - Reorder by drag (Pointer Events, auto-scroll, placeholder) with a keyboard alternative
    (Alt+↑/↓) for accessibility.
  - Remove, play next, clear, add to playlist. Shuffle / repeat toggles and crossfade slider.
- **Karaoke view** (music): full-screen lyrics with the active line highlighted and
  romaji / translation toggles (M5).
- **Preferences**: one panel with sections (Playback, Subtitles, Image, Shortcuts, Reader).
- **Style**: `global.css` tokens, dark only, Tailwind without inline `<style>`,
  focus-visible, contrast ≥ 4.5:1, `aria-live` on track changes.
- **Showcase**: `/showcase` entries for MiniPlayer, QueuePanel, surfaces and PlayerDock
  with fixtures (AGENTS.md requirement).
- UI work starts from a user-approved mockup (same flow as `music-player.md` T7).

---

## 6. File layout (new `player` domain)

New alias `@player` → `src/domains/player` in `tsconfig.json`, `astro.config.mjs` and
`vitest.config.ts`. Unit folders, files ≤ 150 lines.

```
src/domains/player/
  types/              media-item.ts, engine.ts, commands.ts, playback.ts, prefs.ts
  constants.ts        HISTORY_CAP, PRELOAD_LEAD_SECONDS, SKIP_BUTTON_HIDE_MS = 5000, …
  utils/
    seeded-shuffle/   util.ts   (mulberry32 + Fisher-Yates)
    keyboard-map/     util.ts
    youtube-ref/      util.ts
  services/
    queue/            service.ts (reducer), helpers.ts
    coordinator/      service.ts, crossfade.ts, preload.ts
    engine-registry/  service.ts (kind → lazy import())
    transport/        local.ts, types.ts (PartyTransport later)
    media-session/    service.ts
    persistence/      service.ts (safe localStorage)
  engines/
    episode/ music/ youtube/ manga/    (engine.ts + helpers each)
  filters/            pipeline.ts, webgpu/, webgl/, shaders/ (lazy)
  manga-sources/      fixture/, api/, types.ts
  stores/use-player-store/   store.ts, selectors.ts
  commands/           index.ts (dispatch API for vanilla scripts)
  components/
    MediaShell/ MiniPlayer/ QueuePanel/ PlayerDock/ (Astro) PlayerPrefs/
    surfaces/EpisodeSurface/ MusicSurface/ KaraokeView/ TrailerSurface/ MangaReader/
  showcase/entries.ts
  fixtures/
```

The LRC parsing already lives server-side (`music-lyrics.md`); the client consumes parsed
lines and needs no LRC parser.

---

## 7. Backend changes

1. **Episode playback resolve** for the engine: fresh signed sources for
   `(malId, episode)` — reuse `GET /api/anime/[malId]/episodes/[number]` or add a
   `/playback` sub-route.
2. **Streaming**: variant probe + synthetic master (§3.1.1); CORS on `/api/stream` for Cast
   receivers (E9). Coordinate with the playback sessions.
3. **Music**: done (sources, lyrics, previews, plays, playlists, mixes). Only the alignment
   worker's latency matters to the karaoke UX (`cutStatus: 'pending'`).
4. **Progress**: `watch_progress` stays. Add `manga_read_progress` (and optionally a
   generic `media_progress`) when the reader gets a backend.
5. **CSP** (`src/config/security-headers.ts`): no change for YouTube (`postMessage`
   control, `frame-src` already has nocookie, `img-src` already has `i.ytimg.com`). The Cast
   SDK is covered by gstatic. `script-src` changes only if a media element that loads
   `iframe_api` is adopted.
6. **Party (future)**: WebSocket rooms, shared reducer, clock sync. Not built now.

---

## 8. Build phases

Each phase gets its own feature document (`odd/tasks/<feature>.md`), branch and
~400-line reviewable slices.

| Phase | Content                                                                                                                                                 | Depends on |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| F0    | Types, queue reducer, seeded shuffle, commands, zustand store, LocalTransport, persistence                                                              | —          |
| F1    | Persistent MediaShell + PlayerDock + MiniPlayer + basic coordinator + MusicEngine (audio); move `anime-themes` and quick-search to `dispatch`; play log | F0         |
| F2    | EpisodeEngine: move Video.js into the shell, real resume, keep failover, auto-hiding skip, speed, shortcuts, Media Session; delete the legacy player    | F1         |
| F3    | QueuePanel: drag / keyboard reorder, history, shuffle / repeat UI, crossfade + preload; playlists / mixes into the queue                                | F1         |
| F4    | Advanced episode: language × mode matrix, subtitle styling (renderer), Document PiP, next episode                                                       | F2         |
| F5    | Music: audio / video mode, versions / resolutions, karaoke view, previews slot, loudness                                                                | F1, F3     |
| F6    | Trailers: YouTubeEngine with facade                                                                                                                     | F1         |
| F7    | Cast / Remote Playback / AirPlay                                                                                                                        | F2         |
| F8    | Manga reader on the server manga sources + fixtures (formats, modes, zoom, languages)                                                                   | F1         |
| F9    | Filter / upscaling pipeline (video and manga)                                                                                                           | F2, F8     |
| F10   | Backend: variant probe (E2)                                                                                                                             | F2         |
| F11   | Party mode (WS backend + PartyTransport + clock / drift sync)                                                                                           | F0–F3      |

---

## 9. Verification

- **Unit (Vitest, node)**: queue reducer (enqueue / move / remove / next / previous /
  history, seeded shuffle determinism, repeat, restore); coordinator with fake
  `MediaEngine`s (preload, crossfade, unplayable skip); keyboard map; `parseYouTubeRef`;
  `MediaItem` mappers; transition policy per kind; manga fixture source; CBZ natural order;
  quality preference resolution (E1) and quality classifier (§3.1.1).
- **Components**: `renderToStaticMarkup` with `vi.mock('@videojs/react')` (pattern in
  `src/domains/anime/__tests__/components/videojs-episode-player/episode-player.test.tsx`);
  `// @vitest-environment happy-dom` for interaction.
- **E2E (Playwright `ui`)**: play an episode, navigate away → it keeps playing and the
  mini-player appears; navigate back → it re-docks; enqueue a theme from anime-themes and see
  it auto-advance; basic shortcuts.
- **Gate**: `bun run format → check → check:types → test → build`; `test:e2e` in F1 / F2
  (layout wiring).
- **Manual**: initial shell weight (< 10 KB gz without engines); hls.js, YouTube embed,
  pdf.js and fflate download only on use; upscaling frame time on an integrated GPU.

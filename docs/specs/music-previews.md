# Music previews

A music card previews the track's **own audio**; there is no preview endpoint and no external
provider call on this path (`GET /api/music/:id/preview` was removed).

## Interaction

- **No hover.** Hovering or focusing a card never starts a preview (the hover delay, the
  delegated hover/long-press listeners and the "preview on hover" behavior are gone).
- **The small button is the preview.** `PreviewButton` (a `PreviewRing`, `aria-label`
  "Play 30-second preview" / "Stop preview", `aria-pressed`) toggles a 30 s preview of the card's
  track. A second click stops it. Only one preview plays at a time: starting another replaces it.
  It stops when its 30 s end, and steps aside (no resume) when real playback starts.
- **The card is the play.** Clicking the card anywhere except the preview button, the title link
  and the store links plays the full song and opens its page, `/music/<id>`, with the big docked
  player (`openMusicPlayer` → `playNow` + client navigation; see `music-page.md`). Shift+click
  enqueues and stays on the page; Cmd/Ctrl/middle click opens the page in a new tab. A running
  preview is dismissed first, without resuming the queue it paused. The card carries a real link
  stretched over it (`ThemeCardPlay`, `<a href="/music/<id>">`, `aria-label` "Play <title>",
  `data-theme-play`); the preview button, the title link (to the anime) and the store links sit
  above it as separate controls, so no interactive element is nested in another. Enter on the
  link plays and navigates.
- Surfaces sharing this behavior: the anime detail themes list (`ThemeRow`), the music search list
  rows (`SearchSongCard`) and the grid/shelf tiles (`SearchSongTile`).

## Payload and window

- The card payload carries what the preview needs, so nothing is fetched to start it:
  `audioUrl` (`/media/music/:id/audio`, same-origin, range-capable) and `duration` (seconds,
  `null` when unknown; optional field).
- Window: ~30 s (`PREVIEW_MAX_SECONDS`). It starts at `floor(30%)` of the duration when the
  track is longer than 40 s, otherwise at 0 (`computePreviewStart`, `@player/utils/preview-window`).
  The audio's own duration wins once metadata loads; the card `duration` is the fallback.
- A card without `audioUrl` shows no preview control (`PreviewButton` renders nothing) and no
  card play surface.

## Instant start

The point of the button is to audition songs fast, so click-to-sound latency comes first.

- Audio is **primed on intent**, never on visibility: card `pointerenter`, `focusin` and a passive
  `touchstart` create its `<audio>` with `preload='metadata'` (no full-file download) and park
  `currentTime` at the window start as soon as the duration is known (`previewSlot.prime`,
  `usePreviewPriming`). Priming is skipped when `navigator.connection.saveData` is true. It is
  released on `pointerleave` / `focusout` when the track is not active and neither hover nor focus
  remains on the card. At most 3 primed elements live (`PREVIEW_PRIME_MAX`, least recent dropped).
  Priming never plays audio.
- `previewSlot.start` calls `audio.play()` **synchronously** inside the click (no await before it,
  so browser autoplay policy sees the user gesture), then moves to the window if the element is not
  there yet. The ring shows the loading state at once. After a preview ends its element is primed again only
  while hover or focus is still on the card.
- A blocked autoplay (`NotAllowedError`) shows the ring's error state instead of failing silently.
- A track whose preview fails on both attempts is remembered for the session (`unavailable.ts`,
  in memory only): its ring renders `unavailable` ("No preview", disabled).

## Rules

- Try-before-play only (S3): never enqueued. Each start is logged with
  `POST /api/music/:id/play` and `source: 'preview'` (see `music-plays.md`).

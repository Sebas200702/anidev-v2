# Up-next queue (episodes, chapters, song lists)

Starting an anime episode, a manga chapter or a song of a list queues what
follows it, as `origin: 'auto'` items (playing something from another context
drops them).

- **Page size:** `QUEUE_PAGE_SIZE = 100` items per page
  (`utils/queue-window/constants.ts`).
- **Top-up:** when the auto items still ahead of the current one drop to
  `QUEUE_LOW_WATER = 20`, the next page is queued. Idempotent: queued uids are
  never added twice.
- **Episodes:** the episode page inlines only the window around the current
  episode (`data-upcoming`, unchanged compact `{ n, t, i }` list). The rest is
  read lazily from `GET /api/anime/:malId/episodes?page&limit=100` (the page of
  the last queued episode and the one before it, to absorb numbering gaps),
  never blocking playback. Episodes are ordered by number; gaps are skipped.
- **Chapters:** the reader session's chapter list (same language), one page at
  a time.
- **Song lists:** `playMusicList(items, startIndex)` plays the start song and
  queues the following ones; the anime themes list does this for the clicked
  card. No playlist page exists yet, so no other surface calls it.
- **Queue UI:** the heading shows `N items`; when more remain it adds
  "Loading more as you watch · N more episodes/chapters/songs".

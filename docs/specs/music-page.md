# Music page (`/music/<id>`)

The big player of a song: the docked music player (audio bar, lyrics stage, karaoke, side
queue) on the song's own page.

## Route

- `GET /music/<id>` is public (`/music` in `publicRoutes`). `<id>` is the internal music id; a
  non-numeric id or a missing song answers the site 404 (`Astro.rewrite('/404')`).
- Container page `src/pages/music/[id].astro`: reads the song through `musicService`, the anime
  it first belongs to through the anime-music repository, and renders `SongBreadcrumb`
  (`Music › anime or artist › song`), `PlayerDock` (music item, side queue) and `SongTitleBlock`
  (cover, `Opening · Anime`, title, artist). Title `<song> · <artist> - AniDev`.
- The dock item is built by `createMusicItem` with the same `resourceId` (`music:<id>`) as the
  item a card starts, so arriving with that song current only docks the player; a direct visit
  shows the cover with a "Play" overlay.

## Card click flow

- Every music card surface (anime themes, search rows and tiles, quick-search song rows) goes
  through one helper, `openMusicPlayer(input)` (`@player/utils/open-music-player`): stop any
  preview, play the song now (inside the click, so audio may start), then navigate to
  `/music/<id>` with the Astro router. The shell persists, so the audio keeps playing.
- Already on `/music/<id>`: no navigation. Same song already current elsewhere: it is kept,
  resumed if paused, and the page opens.
- Modified clicks (Cmd/Ctrl/Alt/middle) are left to the browser; Shift+click enqueues.
- The mini-player's expand button opens the same page (`getItemRoute` → `/music/<id>`).

## Lyrics: languages, translation and sync

- `GET /api/music/:id/lyrics[?cut=…][&lang=es|en]` serves lines `{ timeMs, text, romaji? }` plus
  `translations` (by language code, aligned to `lines` by index, with `source` and an honest
  `label`), `onDemand` (machine translations a `lang` request can add), `language` and
  `romajiStatus` (`ready | partial | latin | unavailable`).
- Romaji: `wanakana`, local and deterministic. Kana-only lines convert; lines with kanji get no
  romaji (no dictionary), so coverage is `partial` for kanji-heavy songs. Latin lyrics show
  "Already in Latin script" instead of a useless toggle.
- The scraper's generic `translation` is labeled by its detected script (usually Chinese for
  netease), never "Translation" when the language is known.
- Machine translation is off unless `LYRICS_TRANSLATION_URL` (LibreTranslate-compatible,
  `POST {url}/translate`) is set; `LYRICS_TRANSLATION_API_KEY` is optional and only valid with the
  URL. Only CJK segments are sent, in stanzas of 8 lines; non-English sources pivot through
  English for Spanish; unchanged lines are retried with neighbours, then shown as the original.
  Results are cached per version, song, language and text for 7 days. The UI marks them
  "Machine translation · may be inaccurate". Latin-script songs get no machine translation.
- Sync limits: no alignment worker exists. Lyrics timed for the full song over a shorter cut
  (audio more than 15% shorter than the last timestamp) show "Full-song lyrics · timing may
  drift". An optional "Fit to this version" scales timestamps linearly (approximate, off by
  default). Offset and fit are remembered per song (`anidev:lyrics:offset:<id>`,
  `anidev:lyrics:fit:<id>`). After the last timestamp the final line stays active.

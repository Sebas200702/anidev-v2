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

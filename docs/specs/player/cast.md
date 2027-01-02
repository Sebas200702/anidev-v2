# Player cast: session lifecycle

Capability: casting episode, music and manga playback to a TV.
Code: `src/domains/player/cast/**`.

## Requirements

- Dismissing the Google Cast device picker is a quiet disconnect; it never marks Google Cast unavailable. Only an SDK load failure does.
- When no backend can start and at least one failed, a toast says "Could not connect to the TV" with Retry, which tries the same backends again.
- Google Cast is offered only when the page origin is reachable by a receiver (public HTTPS host).
- When a page-driven session starts, the local video pauses.
- The cast button never refreshes availability itself; the cast engine decorator does after each load and on destroy.
- Destroying an engine only detaches it from the controller. The session belongs to the controller, so the next engine adopts it and loads its content on the same TV. A destroyed engine makes no further calls on the session or its own video.
- Leaving the player area entirely keeps the session (the TV keeps playing, like a YouTube cast). It ends only through an explicit stop (cast button, "Stop casting") or when the TV or the viewer disconnects.
- Local playback resumes at the TV position (and keeps playing if the TV was playing) however the session ends: the release uses the state taken before `end()` for "Stop casting", and the last state the receiver reported for a TV-side disconnect, whatever order the SDK fires its disconnect in.
- A source, language or quality switch that changes the cast URL reloads the receiver at the TV's current position. A receiver paused at that moment stays paused.
- A receiver playback error (idle reason `ERROR`) keeps the session, is reported as an `error` change, flags `session.hasError` and shows "The TV could not play this video". It is never reported as the end of the episode.

- The quality and the audio language are part of an HLS cast URL (`?height=`, `?audio=`): `/api/stream` narrows the master playlist to that variant and that audio rendition, because the receiver cannot be told to pick one. "Auto" sends no height. A level hls.js changes by itself reloads nothing. Parameters that match nothing leave the playlist whole.

## AniDev receiver (TV screen)

Used when `PUBLIC_CAST_APP_ID` is set; otherwise the stock receiver plays and none of this applies. Production takes it from the repository variable of the same name (`deploy.yml`), and the receiver must be published in the Google Cast console for devices that are not registered for testing. The page is `/cast/receiver`; the sender talks to it over `urn:x-cast:app.anidev.player`.

- Before each load the sender sends the screen settings, the subtitle style and the episode as the page knows it; the catalog facts follow when they arrive. Reloading the same episode (quality, audio, source) shows the buffering mark, not the loading screen, and keeps the facts on the TV.
- Pausing shows the progress bar at once. The artwork and the facts cover the picture only after six seconds without activity; a remote key or a changed setting restarts the wait.
- A notice says what changed only when a setting really changed.
- Subtitles rise over the progress bar and the skip ticket, and hide under the paused facts.
- The clock is off unless the viewer turns it on.
- The TV keeps playing when the page that started it goes away (tab closed, computer asleep): only an idle or failed receiver closes with its last sender. "Stop casting", Back on the remote and the limits of the Cast SDK (5 minutes loading, failed or idle, 20 paused) still close it.
- The receiver tells `POST /api/cast-report` when it starts, loses its last sender, fails to play and closes, with the state, position and uptime; nothing identifies the viewer. Each one is a `Cast receiver report` log line. `killed` is sent by the next start when the last session never closed: the TV ended the page, often for memory.
- With every load, and when it changes, the sender sends its queue (50 items at most, with the repeat, the questions "Go on to the next" and "still there?", and the language and quality on screen). When the last sender leaves, the TV says so ("Your phone disconnected") and goes on through that queue: it asks the same playback API for the next episode or song, in the same language, and passes over what it cannot open.
- A connected sender goes first. If it does not load what comes next in 25 seconds (a locked phone stays connected but stops running the page), the TV does it. It then tells the sender with `moved`; the page jumps to that item without loading it again. A page that was reloaded meanwhile only takes the session back if it shows what the TV plays.
- On its own the TV does not turn manga pages or play trailers (they are left out of the queue), does not skip segments by itself and does not save the progress or the history: those need the session of the viewer.
- The sender sends one accent colour; the receiver mixes the lighter and darker steps.

## Settings while casting

- The episode settings start with "Playing on" (the TV, "Stop casting") and, on the AniDev receiver, "TV screen": episode title, progress bar, clock, up next card, skip ticket and accent. Those choices change the TV only and are kept in this browser (`@player/cast/tv-ui`); everything else is the viewer's own preference.
- "Image enhancement" is not offered while casting.
- The mini player and the mobile bar name the TV instead of the series.

## Handover and resync (T1)

- A new engine adopts the live session and loads its own content on the same TV, so moving between episodes, songs and chapters never drops the cast.
- Starting a page-driven session, a source, language or quality switch and a TV error follow the rules above; the TV position is read back before a reload so playback resumes where the TV was.

## Rate and subtitle style (T3)

- Every load carries the current playback rate (`request.playbackRate`) and the viewer's subtitle style (`textTrackStyle`: font scale, colors, edge, font family). Missing preferences fall back to the default style.
- A rate change during the session is sent as `SET_PLAYBACK_RATE` (reload at the current position as fallback). A style change is sent as an `EditTracksInfoRequest`. With overlapping loads only the latest one settles the pending state, and a rate or style chosen during a load goes out with the next load request.

## Music (T4)

- The music player casts the audio stream in audio mode and the music video in video mode, each with its own content type (`audio/*`, `video/mp4`, `video/webm`).
- A mode switch, or the automatic video-to-audio fallback, reloads the TV with the new target at the current position.
- A warm engine (gapless or crossfade look-ahead, `hold()`/`publish()`) never talks to the TV while it preloads and does not take the controller's source slot or resume locally when the session ends. When it is published it claims the slot and loads its song on the TV at that moment; only the engine that owns the slot resumes locally on session end.

## Manga (T4)

- The manga reader casts the current page image (position `0`) and follows page turns by loading the new page on the TV.
- Signed page URLs have no image extension, so they fall back to a generic image content type.
- Leaving the reader only unbinds the session; the TV keeps showing the last page. A page whose load failed is retried on the next page event.

## Metadata and poster (T5)

- `CastTarget.metadata` (optional) describes the media for the receiver: `episode` (series title, episode number and title), `music` (title, artist, anime as album) or `manga` (title, chapter and page, cover). `artworkUrl` and `title`/`subtitle` stay as the fallback when it is absent.
- The Google backend (`google-metadata.ts`) maps it to the Cast SDK classes `TvShowMediaMetadata`, `MusicTrackMediaMetadata` and `GenericMediaMetadata`; `images` is set only when there is at least one image, never an empty or broken URL.
- Image URLs are made absolute on the receiver origin in `buildReceiverMedia`.
- Artwork: an episode sends the anime poster (`EpisodePayload.posterUrl`, filled by the episode page) first, then the episode thumbnail; a song sends its cover; a manga page sends the cover, or the page on screen when the chapter has none.

## Music and manga on the AniDev receiver

The sender describes what plays, and each message replaces the one before it:
`track` for a song, `chapter` for a manga page. The chapter is sent again on
every page, chapter or state change of the reader.

- A song shows its cover, title, artist and theme, with the timeline; a music
  video keeps the picture and shows the bar like an episode. Lyrics follow the
  lyrics button of the player, with the lines of the version that plays; the
  two-page manga view is off until switched on under "TV screen".
- The next song of the queue is offered in the last seconds.
- A chapter shows the page the reader is on. The TV remote asks the sender to
  turn: left and right follow the reading direction. Past the last page the TV
  offers the next chapter, or says it was the latest. A chapter no source has
  says so and lists the languages that exist.

Remote on a song: OK toggles, left and right move 10 s, up is the previous
song, down the next. The remote cannot turn pages or change songs once the
casting page is closed.

While the page opens another source (audio, server or a quality that needs one)
the TV pauses on its loading screen, for 120 s at most. A load the TV could
not do is tried once more. A change of audio is
announced as audio, not as the quality it brings with it.

The TV keeps its own volume. It changes only when the viewer changes or mutes
the volume of the casting page, not when the page applies it to a new item.

At the end of a chapter, on the page and on the TV, what is queued goes first;
the next chapter of the manga is offered only when nothing is queued.

What ends goes on to what is queued, whatever the two are, on the page and
while casting, unless "Go on to the next" is off for the kind that ended. An
episode with a next card on screen leaves it to the card.

The queue has two rows: the viewer's, and the episodes and chapters the player
lined up, which play in their own order once the viewer's row is done. Shuffle
never mixes the automatic row, and it cannot be reordered.

- A load that is not a manga page takes any chapter off the TV.
- A finished song leaves the screen after 5 seconds without another one.
- When what the viewer queued is done and the next item is the automatic order
  of another series, nothing starts by itself: the page asks "Your queue is
  done" with a Continue button.
- The automatic order stays queued while songs or trailers play; only another
  series replaces it.
- The receiver tells the sender when the media played to its end; the sender
  moves the queue on once per load.
- The TV offers whatever comes next in the queue during the last 20 seconds and
  never skips ahead by itself. Back keeps the viewer where they are. The order
  of another series waits for OK, also after the end.
- Up and down on the remote never change the song.
- Left and right on the remote only move a mark with its preview picture; OK
  seeks there once; up, down, Back or 8 seconds drop it.
- Bar, subtitles and skip button stack from the bottom; each drops when what is
  under it is not on screen.
- The TV's up next follows queue changes and the playback preferences: auto-play
  next off or "still there?" wait for OK, and "wait before an episode" is counted
  after the end.
- A chapter on the TV follows the reader's mode: double page, page animation and
  vertical strips (up and down scroll). A page turn shows a box at once and the
  next pages are fetched ahead.
- The bar of a song hides like the one of an episode; a new song shows it for a
  moment.
- A song changing between video and audio says so, on the player and on the TV,
  until the other one plays.
- A source that did not load on the TV can be asked for again with OK.
- Back on the TV closes what is open (timeline, mark, Up next, end of chapter).
  With nothing open and something playing it asks whether to disconnect: OK
  leaves, Back goes on. Only an idle TV leaves at once.
- Asking for the next one on the TV shows its title at once, until it plays.
- A manga chapter opened again is sent to the TV again.
- On the TV a chapter is a strip when its layout or direction is vertical. OK
  zooms a page to the width; up and down scroll it, OK or Back leave the zoom.
- A video that ends on the TV stays at its end and shows what comes as soon as
  the wait is over.
- The TV's "Up next" screen shows the queued item's poster, logo, score, facts
  and synopsis when the catalog has them.
- When the TV says its media ended and the page has not moved by itself (half
  a second later), the sending page plays the next queued item.
  Nothing moves when the viewer is to be asked or chose to stay.
- A source that fails on the TV is asked for again (after 1, 2, 4, 8, 15 and
  30 s) at the same position, showing loading; the error screen and the
  sender hear of it only after the last attempt.
- While casting, "Up next" counts the time left and the next item opens at the
  end; the viewer's extra wait applies only on the device. A newly opened work
  never starts at its last 30 s.
- A song just opened is presented on an "Up now" screen (cover, title, artist
  and theme) while it loads and for at least 4 s.

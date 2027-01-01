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

Used when `PUBLIC_CAST_APP_ID` is set; otherwise the stock receiver plays and none of this applies. The page is `/cast/receiver`; the sender talks to it over `urn:x-cast:app.anidev.player`.

- Before each load the sender sends the screen settings, the subtitle style and the episode as the page knows it; the catalog facts follow when they arrive. Reloading the same episode (quality, audio, source) shows the buffering mark, not the loading screen, and keeps the facts on the TV.
- Pausing shows the progress bar at once. The artwork and the facts cover the picture only after six seconds without activity; a remote key or a changed setting restarts the wait.
- A notice says what changed only when a setting really changed.
- Subtitles rise over the progress bar and the skip ticket, and hide under the paused facts.
- The clock is off unless the viewer turns it on.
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

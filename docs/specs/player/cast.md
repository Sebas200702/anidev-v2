# Player cast: session lifecycle

Capability: casting episode (and later music, manga) playback to a TV.
Code: `src/domains/player/cast/**`.

## Requirements

- Dismissing the Google Cast device picker is a quiet disconnect; it never marks Google Cast unavailable. Only an SDK load failure does.
- Google Cast is offered only when the page origin is reachable by a receiver (public HTTPS host).
- When a page-driven session starts, the local video pauses.
- The cast button never refreshes availability itself; the cast engine decorator does after each load and on destroy.
- Destroying an engine only detaches it from the controller. The session belongs to the controller, so the next engine adopts it and loads its content on the same TV. A destroyed engine makes no further calls on the session or its own video.
- Leaving the player area entirely keeps the session (the TV keeps playing, like a YouTube cast). It ends only through an explicit stop (cast button, "Stop casting") or when the TV or the viewer disconnects.
- A source, language or quality switch that changes the cast URL reloads the receiver at the TV's current position. An hls.js level change of the same master keeps the URL and reloads nothing.
- A receiver playback error (idle reason `ERROR`) keeps the session, is reported as an `error` change, flags `session.hasError` and shows "The TV could not play this video". It is never reported as the end of the episode.

# Streaming: segment Content-Type

`/api/stream/.../seg/...` responses carry the real container type of the
segment, not the one the upstream CDN claims.

- Upstream CDNs disguise MPEG-TS segments as `image/jpeg` or
  `text/vnd.trolltech.linguist`. The Chromecast receiver (Shaka Player) trusts
  `Content-Type`, so a disguised type drops the variant (error 4032) or breaks
  `addSourceBuffer` (3015).
- When the upstream type is `image/*`, `text/*` or `application/octet-stream`
  and the body starts at byte 0 (`200`, or `206` with `Content-Range: bytes 0-`),
  the proxy peeks 189 bytes and sends `video/mp2t` (a whole 188-byte packet
  starting with `0x47`, next sync byte at 188), `video/mp4` (fMP4 box at offset
  4) or `audio/aac` (ADTS). Unknown bytes keep the upstream type.
- Short bodies (e.g. a 16-byte AES key starting with `0x47`), mid-segment
  `206`s and non-disguised types are never altered or peeked.
- The body is streamed unchanged. `HEAD` reports the same corrected type.
- Playlists and VTT are unaffected (they have their own fixed types).

Code: `src/domains/streaming/services/streaming/segment-type.ts`,
wired in `shape-response.ts`.

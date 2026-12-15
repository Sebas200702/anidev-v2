# Subtitles bound to their source

Subtitles belong to the source that plays the video: the player loads the soft
subtitle of the playing source first, then the scraper's order, so a track from
another server never drifts against the video. Branch `feat/subs-bound-to-source`
(stacked on `feat/player-music`).

## Specs

- **S1** — Memory `player-language-two-choices` (user, 2026-12-14): "The scraper (Miruro and other sources) must bring the subtitles each source uses, linked to that source, with every language it carries."
- **S2** — "Soft-sub priority: same source as the playing video first, then the source priority already defined in the scraper." Hardsub only when no soft subtitle exists in that language; a dub has no subtitles (already shipped in the settings aside).
- **S3** — Reason (user): subtitle desync — "subs from a different source than the video drift".

## Tasks

| ID  | Specs  | Task                                                                                                                                                         | Route  | Commit   |
| --- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | -------- |
| T1  | S1     | Streaming keeps each track's `provider` (resolve schema, cache, rows, playback API); one track per provider and language, signed with that provider's source | inline | 2c4ae679 |
| T2  | S2, S3 | Player picks, per language, the track of the playing source, else the first in server order; re-picks when the server changes                                | inline | 2c4ae679 |

## Log

- **L1** (2026-12-14): "recuerdas lo que te dije de los subtitulos que solo se combiene con la fuente que le corrresponde y que si habia que actualizar el escraper, eso esta hecho o no?" → "Yes, start it".
- **L2** (2026-12-14): Explore. The scraper already binds subtitles: Miruro builds each server's tracks with the same `provider` as its video (`miruro-watch.ts`), the registry keeps `provider`, and `/v1/resolve` returns it. No scraper change. anidev drops it: `scrapedSubtitleSchema` parses only `language`/`src`, the cache stores `{language, src}`, and `mintEpisodeSubtitles` keeps the first track per language from any provider, signed with the primary source.
- **L3** (2026-12-14): 2c4ae679 — T1 and T2 in one commit (one behaviour: the provider travels end to end and the player uses it). Server switches and failover already re-run `finishOpen` → `subtitlesOf`, so the pick follows the playing source. Old cache entries (no provider) degrade to the previous one-per-language behaviour until they expire (24 h).

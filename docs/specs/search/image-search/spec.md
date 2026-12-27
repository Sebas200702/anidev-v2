## Purpose

Documents the franchise-first answer (S25). It also documents the hash layer (layer 0) answer of `POST /api/search/image` when one image matches several catalog anime (S19). It also documents the scene layer (S21), the own frame index that answers episode screenshots. It also documents how the Vision LLM layer resolves an identification to one catalog entry or to grouped candidates (S23). The rest of the image search cascade (trace.moe, AnimeTrace) is out of scope here.

## ADDED Requirements

### Requirement: A multi-anime hash match answers with grouped candidates

When the winning tier of hash candidates (catalog `anime_media_hash` and learned memory, exact SHA-256 or perceptual) points to more than one distinct non-adult anime, the response SHALL be `layer: 'hash'`, `confident: false`, `layersTried: ['hash']` and SHALL carry `candidateGroups` (franchise groups, best first); `results` SHALL be the same candidates flattened in group order, and the cascade (trace.moe, AnimeTrace, Gemini) SHALL NOT run. `matchType` and `hashMatch` describe the best candidate.

#### Scenario: The same artwork is listed under two anime

- **WHEN** an upload matches posters of two different anime
- **THEN** the response has `candidateGroups`, `confident: false`, and no cascade provider is called

#### Scenario: Single-anime and no-match answers are unchanged

- **WHEN** the match resolves to one anime (or to none)
- **THEN** the response has no `candidateGroups` key and is identical to the pre-S19 response

### Requirement: Candidates are grouped by franchise and ordered deterministically

Anime are grouped into connected components over `anime_relation` rows of type Sequel, Prequel, Side Story, Alternative Setting, Alternative Version, Parent Story, Full Story, Spin-off and Summary (either direction, at most 6 hops, never through adult anime) in one set-based reachability walk seeded only with the matched ids (distinct nodes shared by all seeds, per-seed hop count resolved in code). Adult anime are excluded. Groups are ordered by their best match (exact before perceptual, then pHash, then dHash distance), then by `members`; candidates inside a group follow the same rule. A group's `franchise` is the title of its most popular anime. When only one anime remains after exclusions the answer is the ordinary single-anime one; when the franchise query fails each anime is its own group.

#### Scenario: Two franchises

- **WHEN** four anime match and two pairs are linked by a Sequel relation
- **THEN** `candidateGroups` holds two groups of two, each titled by its most popular member

### Requirement: Picking a candidate is a feedback confirmation; nothing is learned automatically

A multi-anime answer SHALL NOT write learned memory. The `feedbackToken` of such a response carries the candidate ids; `POST /api/search/image/feedback` with `{ token, verdict: 'confirm', malId }` stores a `pending` `user_confirmed` vote for that candidate and answers `pending: true`; the vote is served (tier 0) only once 2 distinct users picked the same anime for the same image hash, and until then the hash layer keeps answering with the candidate list (pending rows are never read). A `malId` outside the candidates is rejected with `400`. A `confirm` on a single-result answer is unchanged (active at once, `pending: false`). The answer is not cached (like every hash answer).

On a multi-anime token a `correct` verdict MAY name an anime outside the candidates ("none of these, it's X"); it still goes through the same 2-distinct-user quorum before being served.

#### Scenario: A signed-in user picks a candidate

- **WHEN** the user presses "This one" on a candidate card of the search image modal
- **THEN** a `confirm` with that `malId` is posted as a pending vote; after a second distinct user picks the same anime, later uploads of the image resolve to that anime

### Requirement: A scene layer answers episode screenshots from the own frame index

When `IMAGE_SEARCH_SCENE_ENABLED` is true, the `auto` cascade runs the scene
layer in the episode-screenshot slot, after the hash layer and before
`trace.moe`. It hashes the query like the hash layer (`computeQueryHashes`:
the original and, when borders or letterbox bars matter, the trimmed variant),
looks the hashes up in `scene_frame` with the banded Hamming lookup (a frame is
a candidate when it equals the query on any of its eight 16-bit band columns;
top 1000 candidates, exact `bit_count` re-rank, adult anime excluded) and groups
the hits per anime and episode within 5 s, like `trace.moe`.

A frame is accepted when its combined pHash+dHash distance is at most
`SCENE_MAX_DISTANCE` (12, the 0-false-positive point of the 100-anime pilot,
`docs/research/scene-index-pilot-100.md`). An accepted answer has
`layer: "scene"`, `confident: true`, the anime in `results` (best distance
first, one entry per anime) and `scene: { malId, episode, from, to, at,
similarity }` (seconds into the episode; `similarity = 1 - distance / 128`).
The search modal shows `EP <episode> · <m:ss>` on the answering row.

Portrait images and URL inputs without bytes skip the layer. The layer shares
the 5 s search budget and has its own 5 s cap (`SCENE_STEP_TIMEOUT_MS`, equal to the whole budget, so the scene lookup is never cut earlier than the cascade itself); a failure or timeout falls
through to the next layer and the result is not cached.

#### Scenario: A screenshot within the threshold

- GIVEN a frame of an indexed episode and `IMAGE_SEARCH_SCENE_ENABLED=true`
- WHEN the image is searched in `auto` mode
- THEN the answer is `layer: "scene"`, `confident: true`, with the episode and time
- AND `trace.moe` is not called

#### Scenario: Nothing within the threshold

- GIVEN a frame whose closest indexed frame is farther than 12
- WHEN the image is searched
- THEN the scene layer gives no candidate and the cascade continues (`trace.moe` if enabled)

### Requirement: The scene and trace.moe layers are switched by flags

| `IMAGE_SEARCH_SCENE_ENABLED` | `IMAGE_SEARCH_TRACE_MOE_ENABLED` | Screenshot slot                                                                |
| ---------------------------- | -------------------------------- | ------------------------------------------------------------------------------ |
| `false` (default)            | `true` (default)                 | `trace.moe` only: behavior and response identical to before (no `scene` field) |
| `true`                       | `true`                           | scene first, `trace.moe` when the scene layer gives no answer                  |
| `true`                       | `false`                          | scene layer alone                                                              |
| `false`                      | `false`                          | no screenshot layer (the cascade continues with the art layers)                |

The forced `trace_moe` mode ignores the flags. The result cache key does not
include the flags, so cached answers survive a flag change until they expire.

### Requirement: The scene index is loaded from the local index files, incrementally

`bun scripts/scene-index/load-db.ts --data-dir <dir> [--db <url>]` reads the
finished episodes (those with a sidecar) that are not yet in `scene_frame` and
inserts their frames in bulk (`ON CONFLICT DO NOTHING` on `(anime_id, episode,
pts_ms)`), so it can run repeatedly while indexing continues. Before inserting
it applies the index-time filter of the pilot (flat frames, and frames within
pHash+dHash distance 4 of a frame of another anime) over the batch and the rows
already stored; stored rows that become shared are deleted. Anime missing from
the `anime` table are skipped and reported.

### Requirement: Openings and endings are indexed once per theme and answered as "Opening" / "Ending" (S22)

A series can have several openings and endings (OP1 in episodes 1-13, OP2
afterwards, an episode-specific ED, an episode without OP). The indexer
(`scripts/scene-index/run.ts`, whole HLS episodes; `--no-aniskip` turns it
off) asks the app's skip-times service for the `op` / `ed` intervals of each
episode (`mixed-*` are folded into Opening / Ending by the service, `recap` is
ignored) and decides per interval by content, never by episode number:

1. Segments entirely inside the interval shrunk by 1 s are the interior; an
   interval with no whole segment inside is indexed like any other part.
2. A probe of 1-2 segments from the middle of the interior (about 4-8 s) is
   downloaded and hashed (pHash + dHash; the T22 radius 4 and a strict
   majority miss fast-cut themes because the probe is sampled at another phase
   of the 3 fps grid, measured: 0 % of unrelated frames within 20, 61 % of a
   same-theme probe). When at least 40 % of its frames
   lie within combined Hamming distance 20 of a frame of a
   theme registered for that anime (`<dataDir>/oped/<malId>.json`), the theme
   is known: the rest of the interval is neither downloaded nor decoded and
   frames of its partial edge segments are dropped.
3. Otherwise it is a new theme: the whole interval is indexed, the frames are
   registered as `op<n>` / `ed<n>` (in order of discovery) and the sidecar gets
   `tags` (the interval and its theme) and a `skip` report (intervals,
   decisions, segments skipped, probe bytes, estimated bytes saved).
4. Without AniSkip data the episode is indexed whole, as before.

The registry is merged under a lock file and replaced with tmp + rename, so no
theme is lost. Two shards that meet a new theme at the same time both index it
(a cost, not an error); the second registration reuses the first theme's id.

`scene_frame.segment` (`op` | `ed` | null, check constraint, migration `0041`)
is set by the loader for frames inside a tagged interval. Frames shared with
another anime are still dropped by the T22 rule; sharing within one anime
(two themes reusing a shot) never drops a frame. When the best frame of an
answer is tagged, `scene` is `{ malId, segment: "op" | "ed", similarity }`
(no episode or time; fields stay absent on every other answer) and the row
shows `Opening` / `Ending` instead of `EP n · m:ss`.

#### Scenario: Episode of a known theme

- GIVEN OP1 is registered for the anime
- WHEN an episode whose OP probe matches OP1 is indexed
- THEN the OP segments are not downloaded and the episode has no `op` frames

#### Scenario: Second opening

- GIVEN OP1 is registered and episode 14 has a different OP
- WHEN episode 14 is indexed
- THEN its OP is indexed whole, tagged `op` and registered as `op2`

#### Scenario: A query at the opening

- GIVEN a frame of a tagged opening
- WHEN the image is searched
- THEN the answer is the anime with `scene.segment: "op"` and no episode or time

### Requirement: The Vision LLM identifies the entry, not only the name (S23)

The Vision LLM is asked for more than a title: romaji / English / native titles, franchise, season number, part or cour, entry type (`TV`, `Movie`, `OVA`, `ONA`, `Special`), season or year (for example "Winter 2026"), recognised character names, studio, the visual cues it used, an overall `confidence` and an explicit `entry_certainty` (`exact_entry` or `franchise_only`). The prompt tells the model to answer `franchise_only` when it cannot tell the season or entry and never to guess a season it is unsure of. Parsing is tolerant: a missing or malformed field becomes `null` (or `[]`), and a missing `entry_certainty` counts as `franchise_only`.

The title matches are widened to every non-adult entry of their franchise (the S19 walk over `anime_relation`) and each entry is scored with the cues: season number (parsed from catalog titles such as "2nd Season", "Season 2", "Third Season", else the entry's chronological position among the franchise's TV entries as the sequel-order proxy), part or cour, type, year, season, recognised characters present in the entry's cast (`anime_character`) and whether the title matched directly. Scores are deterministic; ties order by popularity, then id.

#### Scenario: One entry wins clearly

- **WHEN** the model says `exact_entry`, its `confidence` passes the LLM threshold (0.7) and the best entry's score leads the runner-up by at least `ENTRY_SCORE_MARGIN` (3), or the franchise has a single entry
- **THEN** the answer is that entry, `confident: true`, without `candidateGroups`, and it is learned (`source: 'llm'`) as before

#### Scenario: Franchise only, or a tie

- **WHEN** the model says `franchise_only`, or two entries score within the margin, or the confidence is below the threshold
- **THEN** the answer is `confident: false` with `candidateGroups` (franchise groups, entries ordered by score, at most 4 groups of 10) and `results` is the same list flattened

#### Scenario: Grouped answers are never learned

- **WHEN** the answer carries `candidateGroups`
- **THEN** nothing is written to `image_search_learned_hash`; the user's pick goes through the feedback endpoint and its 2-user quorum (S14, S19)

#### Scenario: A lookup fails

- **WHEN** the franchise, catalog or character lookup fails or times out
- **THEN** the title rows are scored as one group; no error reaches the response

### Requirement: A grounded second LLM call disambiguates a franchise with our catalog data (S24)

The model alone does not know every entry (a season newer than its training data is invisible to it), but the catalog does. When the open answer (S23) is confident, resolves to a franchise with at least two entries and has no clear winner (the answer would be the grouped list), a second call shows the model the query image next to up to 8 franchise entries (`GROUNDED_MAX_ENTRIES`; entries with a catalog image first, TV seasons and movies before the rest, then by score). Each entry is sent as a labelled pair: a metadata line (`Entry A: mal_id | title | english | type | aired year season | episodes | main characters`, the 3 most favourited `Main` characters) followed by one catalog image (`Image A`), a poster (else banner, else background) by `anime_media.priority`. Images are 256 px JPEG thumbnails (q 70) built through the media pipeline (`optimizeMediaByUrl`, so private or hotlink-protected sources work and the media cache is used). The prompt tells the model to judge only from the supplied images and metadata, not from lore, and to answer `{mal_id|null, confidence 0..1, reason}`. Parsing is tolerant (`mal_id` may be a string; `none`, `null` or an id outside the offered entries mean none; confidence is clamped).

The call runs only inside the S8 budget: it is skipped when less than `GROUNDED_MIN_REMAINING_MS` (2 s) remains, has its own timeout (`GROUNDED_TIMEOUT_MS`, 4 s for all attempts, cut by the remaining budget), thumbnails wait at most 1.2 s and an entry whose thumbnail fails is sent without an image. Any failure keeps the S23 grouped answer; such a degraded answer is not cached.

A free extra cue feeds the entry score (no LLM): the nearest catalog image per entry by pHash + dHash Hamming distance from every query hash variant (`findNearestPerAnime`, one SQL with `bit_count`, adult excluded, icon / clearart / clearlogo skipped). The bonus is linear from `HASH_CUE_MAX_BONUS` (3) at distance 0 to 0 at a mean distance of `HASH_CUE_MAX_DISTANCE` (14 bits) and nothing beyond. Entries whose nearest image is the same `src` (one artwork shared by several entries) get no bonus because the image cannot tell them apart. Low-information query images skip the cue.

#### Scenario: The grounded verdict overrides the score

- **WHEN** the model picks an offered entry that is not the best scored one, with confidence at least `GROUNDED_OVERRIDE_CONFIDENCE` (0.85), and that entry scores within `ENTRY_SCORE_MARGIN` of the best
- **THEN** the answer is that entry, `confident: true`, without `candidateGroups`, and it is learned (`source: 'llm'`)

#### Scenario: The grounded verdict agrees with the score

- **WHEN** the model picks the best scored entry with confidence at least `GROUNDED_CONFIDENCE_THRESHOLD` (0.7) and its nearest-hash bonus beats every other entry's by at least `GROUNDED_AGREE_MIN_HASH_LEAD` (1)
- **THEN** the answer is that entry, `confident: true`; without that catalog evidence the answer stays grouped with the entry first (the season, year and type cues come from the same model's memory, and the grounded model tends to repeat its default entry)

#### Scenario: None, low confidence or failure

- **WHEN** the model answers none, an entry that was not offered, a confidence below the threshold, or the call is skipped, times out or fails
- **THEN** the answer is the S23 grouped list unchanged and nothing is learned

#### Scenario: The grounded call is not worth it

- **WHEN** the open answer is already confident, the franchise has one entry, or the open model itself was not confident
- **THEN** no second call is made

### Requirement: Both model calls go through the AI module

The open identification and the grounded disambiguation are the agents `anime-identification` and `anime-entry-match` of `@ai`, which own their instructions and answer schemas. They run on the free vision providers of the module, rotated within their quotas; there is no image search key of its own, and "configured" means that a vision provider is available. NVIDIA never serves them: its terms ban personal data. A URL search is downloaded by AniDev (SSRF-guarded: HTTPS on port 443 only, the socket pinned to the validated address, at most 5 MiB) and sent as bytes; no AI provider receives the URL. Every image sent to an AI provider, uploads included, is re-encoded without EXIF, GPS, XMP or IPTC data; when that fails no third party (trace.moe and AnimeTrace included) receives it, the answer is a no-match and it is not cached. URL searches still pass the URL to trace.moe and AnimeTrace. The agents may fill at most 60% of any daily or monthly quota, and the model's free text is never logged. `POST /api/search/image` allows 10 requests a minute per IP.

Each attempt has 1.8 s and none starts with less than 0.7 s left, so a second provider fits in the S8 budget; such a short attempt that times out sets no cooldown. A provider that fails, times out, is rate limited or answers malformed JSON is followed by the next one; nothing is retried on the same provider.

#### Scenario: No provider, or no quota left

- **WHEN** no vision provider is configured, or all are over quota or cooling down
- **THEN** the answer has no `llmHint` and, in `auto` mode, `layersTried` lacks `vision_llm`; with a quota problem the answer is not cached

#### Scenario: No model takes every grounded image

- **WHEN** the grounded call holds more than 5 images and no available model accepts them all
- **THEN** the query image is sent with the 4 best candidates

### Requirement: The answer is the franchise, never a bare list to choose from (S25)

When an answer identifies a franchise but not the exact entry (the grouped Vision LLM answer of S23/S24, or a hash match whose candidates all belong to one franchise group, S19), the result gains an optional `franchise` block: `{ name, primary, imageEntry, watchOrder }`. `primary` is the franchise's starting point: the earliest TV entry by air date (`anime.aired_from`, else year then season), else the earliest entry. `watchOrder` lists the non-adult entries of the franchise (the S19 walk, at most 30) of type TV, Movie, OVA or ONA in the same chronological order, leaving out Specials, Music, CM, PV and similar types (when fewer than 2 entries remain, every entry is listed; the `probable` entry is always kept), with `malId`, `title`, `type`, `year`, `season`, `episodes` and `probable`. `probable` is set only on independent evidence that singles out one entry: a grounded choice (S24) at or above its confidence threshold that is not the top scored (default) entry, the entry the nearest-hash cue separates from the others (its hash bonus leads every rival's), or, for a multi-entry hash match, a best match that leads the runner-up (exact versus perceptual, or at least 2 pHash bits). Being the top of the scored group is not evidence: otherwise no entry is `probable` and `imageEntry` is `null`. `imageEntry` is `{ malId, confident }` or `null` when the entry is unknown. An exact answer (scene layer, a single confident entry) gets the block only when its entry is part of a multi-entry franchise and is not the primary one. A result without a franchise is byte-identical to before (the field is absent). `confident` keeps its meaning for learning (S23): a franchise answer is `confident: false`, never auto-learned, and the S19 pick and the two-user quorum are unchanged.

The result column shows, for a not-confident answer with a `franchise`: the franchise name as the section label, the primary entry as the answer row (link to its page), one line ("This image is from <entry>" only when `imageEntry.confident`, else "This image belongs to the <franchise> series"), a "Watch order" list in chronological order with the probable entry (when there is one) tagged "Likely this image", and the existing feedback actions (Correct / Not this anime). The result-level chip says "Series match" instead of "Low confidence" when a `franchise` block is the answer; the layer chip is kept. No "choose one" framing: the per-row "This one" buttons are hidden until the user presses the discreet "Know which one it is?" action under the watch order (a collapsed toggle with `aria-expanded`, keyboard accessible); the revealed buttons post the same confirm with the picked `malId`, so the S19 pick and quorum are unchanged. For an exact answer with a `franchise` the normal row is kept and a line "Part of <franchise> · Start with <primary>" links to the primary entry.

#### Scenario: Franchise known, entry not

- **WHEN** the Vision LLM names a franchise of several entries without a confident entry
- **THEN** `franchise.primary` is the earliest TV entry, `watchOrder` is chronological with one `probable` entry, and the UI answers with the franchise and its watch order

#### Scenario: Exact sequel

- **WHEN** the scene layer (or a single confident match) answers season 2
- **THEN** the row is unchanged and the result carries a `franchise` block whose `primary` is season 1, shown as "Part of <franchise> · Start with <primary>"

#### Scenario: No franchise

- **WHEN** the answer is a single-entry anime or the first entry of its franchise
- **THEN** the `franchise` field is absent

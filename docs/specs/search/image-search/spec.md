## Purpose

Documents the hash layer (layer 0) answer of `POST /api/search/image` when one image matches several catalog anime (S19). The rest of the image search cascade (trace.moe, AnimeTrace, Vision LLM) is out of scope here.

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

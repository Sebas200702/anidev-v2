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

Anime are grouped into connected components over `anime_relation` rows of type Sequel, Prequel, Side Story, Alternative Setting, Alternative Version, Parent Story, Full Story, Spin-off and Summary (either direction, at most 6 hops, never through adult anime) in one recursive query seeded only with the matched ids. Adult anime are excluded. Groups are ordered by their best match (exact before perceptual, then pHash, then dHash distance), then by `members`; candidates inside a group follow the same rule. A group's `franchise` is the title of its most popular anime. When only one anime remains after exclusions the answer is the ordinary single-anime one; when the franchise query fails each anime is its own group.

#### Scenario: Two franchises

- **WHEN** four anime match and two pairs are linked by a Sequel relation
- **THEN** `candidateGroups` holds two groups of two, each titled by its most popular member

### Requirement: Picking a candidate is a feedback confirmation; nothing is learned automatically

A multi-anime answer SHALL NOT write learned memory. The `feedbackToken` of such a response carries the candidate ids; `POST /api/search/image/feedback` with `{ token, verdict: 'confirm', malId }` stores a `user_confirmed` entry for that candidate, and a `malId` outside the candidates is rejected with `400`. The answer is not cached (like every hash answer).

#### Scenario: A signed-in user picks a candidate

- **WHEN** the user presses "This one" on a candidate card of the search image modal
- **THEN** a `confirm` with that `malId` is posted and later uploads of the image resolve to that anime

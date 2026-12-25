# user/anime-lists Specification

## Purpose

Provides authenticated users with relational anime list management (`watching`, `completed`, `plan_to_watch`, `on_hold`, `dropped`, `is_favorite`, `score`, `episodes_watched`) backed by PostgreSQL foreign keys and atomic upserts.

## Requirements

### Requirement: Authenticated users can upsert and remove anime list entries

The system MUST allow an authenticated user to add, update, or remove an anime entry in their personal list keyed by `(user_id, anime_id)`, validating `status` against the allowed enum and optional `score` between `1` and `10`, and optional `episodesWatched` as an integer `>= 0` or `null` (unknown). Every list entry in a response carries `episodesWatched`.

#### Scenario: Add or update an anime in the user's list

- **WHEN** an authenticated user sends `PUT /api/user/lists` with `{ animeId: 5114, status: 'watching', isFavorite: true, score: 10 }`
- **THEN** the system upserts the row in `user_anime_list` and returns `200` with the persisted entry in the standard envelope

#### Scenario: Remove an anime from the user's list

- **WHEN** an authenticated user sends `DELETE /api/user/lists` with `{ animeId: 5114 }`
- **THEN** the system deletes only that user's `(user_id, 5114)` entry and returns `200` with `{ removed, entry }` where `entry` is the previous snapshot (so the client can offer an undo action) or `null` with `removed: false` when no row existed

#### Scenario: Partial update keeps omitted fields

- **WHEN** an authenticated user sends `PUT /api/user/lists` with `{ animeId: 5114, score: 8 }` for an existing entry
- **THEN** only `score` changes; stored `status`, `isFavorite` and `episodesWatched` are preserved (defaults `plan_to_watch` / `false` apply only when the row is created)

#### Scenario: Unknown anime is a 404, not an infra error

- **WHEN** the `animeId` does not exist in `anime`
- **THEN** the system responds `404 ANIME_NOT_FOUND`

#### Scenario: Undo a removal

- **WHEN** an authenticated user sends `PUT /api/user/lists` with the removed `entry`, including its optional `addedAt` and `updatedAt` (ISO 8601)
- **THEN** the entry is restored with the same status, score, favorite mark, episode count and dates

#### Scenario: The list control offers the way back

- **WHEN** the user changes a status from the list control
- **THEN** a toast says it ("Moved to Completed") with Undo to the earlier status, or to not listed when the title was new; a removal is confirmed first and its toast offers Undo; a refused change rolls back with an error toast

#### Scenario: Unauthenticated list mutation is rejected

- **WHEN** an anonymous client sends `PUT /api/user/lists` or `DELETE /api/user/lists`
- **THEN** the system responds with `401 AUTH_REQUIRED` and modifies no data

### Requirement: Authenticated users can query their lists filtered by status

The system MUST expose `GET /api/user/lists` returning the authenticated user's list entries hydrated with `AnimeCard` metadata, filterable by `status` and `isFavorite`, ordered by `updated_at DESC` with `Cache-Control: private, no-store`.

#### Scenario: Filter list by watching status

- **WHEN** an authenticated user requests `GET /api/user/lists?status=watching`
- **THEN** only entries with `status = 'watching'` for that user are returned, ordered most-recently-updated first

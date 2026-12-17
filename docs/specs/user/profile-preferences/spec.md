# user/profile-preferences Specification

## Purpose

Let the owner save the taste profile collected during onboarding. It feeds
recommendations in Fase 4.

## Requirements

### Requirement: Owner-only preferences update

The system SHALL serve `PATCH /api/user/:userId/preferences`, accepting any
non-empty subset of:

- `fanaticLevel` (`low | medium | high`);
- `frequency` (`daily | weekly | monthly`);
- `preferredFormat` (`tv | movie | ova | ona | special | music`);
- `interests`: what the user comes for (`anime | manga | music`);
- `favoriteGenres`, `favoriteStudios`, `favoriteAnimes`, `favoriteMangas`:
  arrays of positive MAL ids, unique, at most 50 each;
- `favoriteMusic`: array of song ids, unique, at most 50;
- `appearance`: `{ mode: dark | light | system, themeId, accent?, customThemes }`.
  `themeId` is a preset or one of `customThemes` (at most 12, each with `id`,
  `name`, `hue`, `intensity` and a hex `accent`).

Only the profile owner SHALL be allowed. The response SHALL be the updated
profile, and later reads SHALL not be served from a stale cache.

#### Scenario: Owner saves preferences

- **WHEN** the owner sends `{ fanaticLevel: 'high', favoriteGenres: [1, 4] }`
- **THEN** the response is `200` with `preferences.fanaticLevel = 'high'` and
  `preferences.favoriteGenres = [1, 4]`

#### Scenario: Someone else's profile

- **WHEN** a signed-in user patches another user's preferences
- **THEN** the API answers `403` and nothing changes

#### Scenario: Unknown catalog ids

- **WHEN** `favoriteStudios` contains an id with no `producer` row (or
  `favoriteGenres` with no `genre` row, `favoriteAnimes` with no `anime`,
  `favoriteMangas` with no `manga`, or `favoriteMusic` with no `music`)
- **THEN** the API answers `400 VALIDATION_ERROR` listing the unknown ids

#### Scenario: Empty body

- **WHEN** the body has no fields
- **THEN** the API answers `400 VALIDATION_ERROR`

### Requirement: The chosen look follows the user

Every page a signed-in user opens SHALL carry a style sheet with the colours of
their `appearance`, in the first response (no flash of the stock look). Text
SHALL keep a contrast of 4.5:1 with its background in any theme, custom ones
included. Content over video and photographs stays dark in light mode.

#### Scenario: Light theme

- **WHEN** the owner saves `{ appearance: { mode: 'light', themeId: 'sakura', customThemes: [] } }`
- **THEN** the next page they open is light with the Sakura colours

#### Scenario: System mode

- **WHEN** the mode is `system`
- **THEN** the page follows `prefers-color-scheme` without any script

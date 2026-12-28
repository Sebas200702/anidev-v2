# Song page

`/music/:id/:slug`, the docked music player on the shared player page layout.

## Requirement: sections and order

Under the player, full width, the page SHALL show: the song ("This song": cover,
title, facts, store links, previous and next theme), "Openings and endings" of
the song's anime, and "From the artist". The queue column SHALL be as tall as
the player. The page ends there: no lyrics section (lyrics live inside the
player), no information card and no closing CTA.

#### Scenario: openings and endings

- **WHEN** the song's anime has two or more themes and the song is one of them
- **THEN** they show as a numbered path of song cards, openings first, under the
  anime's cover, title, theme counts and a tertiary "View anime" button (at the
  right on desktop, full width under them on phones), and the current one reads
  "Now playing"

#### Scenario: from the artist

- **WHEN** the song has a credited artist with a record
- **THEN** the artist (portrait, facts, biography, "View artist") shows beside up
  to four other songs of theirs as song cards

#### Scenario: missing data

- **WHEN** the song has no anime, or its anime has a single theme
- **THEN** the themes section is left out
- **WHEN** the song has no audio
- **THEN** the player frame says so and nothing is loaded into the player
- **WHEN** the song has no cover or no store link
- **THEN** a placeholder shows, and no store buttons

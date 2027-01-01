# tv Specification

## Purpose

TV mode (`/tv`): the catalog, the players and the sign-in drawn for a screen
seen from a sofa and driven by a remote. It reuses the engines and services of
the web; only the pages, the focus and the controls are its own.

## Requirements

### Requirement: Focus with a remote

The system SHALL move the focus to the nearest control in the direction of the
arrow pressed, and SHALL always show which control has it. Enter SHALL press
it. Back SHALL close the top layer first and only then leave the page. A
pointer SHALL keep working.

#### Scenario: Coming back to a list

- **WHEN** the viewer opens a card and presses Back
- **THEN** the same card has the focus again

#### Scenario: Back as a browser action

- **WHEN** the TV turns Back into "history back" with the settings open
- **THEN** the settings close and the page stays

### Requirement: Entering TV mode

The system SHALL NOT redirect a TV. It SHALL suggest `/tv` once to a browser
that looks like one, and the suggestion SHALL be dismissible.

### Requirement: Three catalogs

The home and the search SHALL offer anime, manga and music. The search SHALL
ask for the three at once from three letters on and show what is popular
before that. A catalog that fails SHALL NOT hide the others. Songs with
nothing to play SHALL be left out.

#### Scenario: Searching

- **WHEN** the viewer types a term of three letters or more
- **THEN** each catalog with results shows a rail, and each card opens a page
  under `/tv`

### Requirement: Manga

`/tv/manga/<malId>` SHALL list the chapters in reading order, 40 at a time,
with the cover of the volume or of the work. The reader SHALL turn pages with
the arrows in the direction the work is read, scroll in a strip, and offer the
next chapter at the end.

#### Scenario: A right-to-left manga

- **WHEN** the viewer presses left
- **THEN** the next page shows

### Requirement: Music

`/tv/music/<id>` SHALL play a song, show its lyrics when there are any and
offer the next song at the end.

### Requirement: Signing in from the phone

`/tv/login` SHALL show a QR and a short code. The phone SHALL open `/link`,
sign in if needed, see which device asks and with which code, and approve or
refuse. Only an account (never a guest) SHALL approve, and only the one that
opened the code. A code SHALL work once and for ten minutes. The password form
SHALL stay available.

#### Scenario: Approved

- **WHEN** the phone approves
- **THEN** the TV opens the home with that account, and the session travels
  only in a cookie

#### Scenario: Refused or expired

- **WHEN** the phone refuses, or the code expires
- **THEN** the TV says so and shows a new code

### Requirement: The rest of the site on a TV

The system SHALL offer under `/tv`, usable with the remote alone: the viewer's
list, the calendar of the next seven days, the whole catalog with filters, the
news, the preferences that matter on a TV, and the pages of characters, people,
studios and artists. A page of an anime or a manga SHALL also lead to its
trailer, its order, its relatives, its songs and its characters.

#### Scenario: Saving an anime

- GIVEN an anime that is not in the list
- WHEN the viewer presses "Add to list"
- THEN it is saved with their default status
- AND the statuses show as buttons, with the focus on the chosen one

#### Scenario: Choosing a filter

- GIVEN the catalog
- WHEN the viewer chooses a genre
- THEN the titles change and the focus stays on that genre
- AND Back leaves the catalog, not the filter

#### Scenario: Another time zone

- GIVEN an episode at 00:30 on Saturday in Japan
- WHEN the viewer is in a country where it is still Friday
- THEN it shows on Friday with the local hour

### Requirement: The same sections as the site

The home, the calendar, the news and the landings of anime, manga and music
SHALL show the sections of the site, in its order, with its closing calls.
What does not work with a remote SHALL change shape, not disappear. A link of a
shared section SHALL open the TV page that stands for it.

#### Scenario: The featured anime

- GIVEN the home with several featured anime
- WHEN the viewer presses right on the last button
- THEN the next anime shows, with the focus on its first button

#### Scenario: Turning a card

- GIVEN "Pick tonight's anime"
- WHEN the viewer turns a card
- THEN its title shows and the focus goes to "Watch"

#### Scenario: Discord

- GIVEN the Discord invite
- WHEN it shows on a TV
- THEN a QR takes the place of its link

## Limits

- AniParty is not offered on the TV.
- Browsers below Chrome 111 are not supported.
- Google, Discord and other providers are not offered on the TV: sign in with
  them on the phone and approve the code.

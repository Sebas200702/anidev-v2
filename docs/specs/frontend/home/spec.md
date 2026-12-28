## Purpose

Defines the home page (`/`): the featured carousel followed by dynamic
discovery sections — category shelves, a clear-art spotlight, a feature banner
the Discord invite and the trending dossier — in a fixed order, closed by the
search call to action. Every section except the dossier draws new content on each request; the
carousel itself is specified in `anime/home-carousel`.

## ADDED Requirements

### Requirement: The home route composes every section server-side

The home route SHALL be the only place that loads the home data. It SHALL load
the carousel first and then the home sections, passing the carousel's anime ids
so the feature blocks skip them, and SHALL render everything server-side as
props to presentational components. A section that fails or finds nothing SHALL
be left out instead of failing the page; an infrastructure failure of the
carousel or the section composition SHALL render the service-unavailable state
with status `503`. The page SHALL carry a visually hidden `h1` ("Discover anime,
manga and music").

#### Scenario: One block fails

- **WHEN** the dossier, a feature block or a shelf throws or comes back empty
- **THEN** the home renders every other section and omits that one

#### Scenario: Database unavailable

- **WHEN** loading the carousel or the sections raises an infrastructure error
- **THEN** the page responds `503` with the service-unavailable message and a
  retry link

### Requirement: Category shelves draw a theme per request

The home SHALL show one shelf per entry of the shelf layout (anime, manga,
anime, music). Each shelf SHALL draw its theme with the generic random-query
runner over the existing list service of its catalog (`sort=popularity`, a pool
of 24): anime and manga draw one broad genre (Action, Adventure, Comedy,
Mystery, Drama, Fantasy, Romance, Sci-Fi, Sports, Slice of Life, Supernatural,
Suspense), music draws a theme type (`OP` or `ED`), and each adds an era
(`2000–2012`, `2013–2019`, `2020–` open) with a 50 % chance through
`yearFrom`/`yearTo`. Shelves of the same catalog SHALL prefer themes their
siblings did not take. When a theme returns fewer than 8 items, the era and then
the genre or format SHALL be dropped and the query retried. Each shelf SHALL show
12 items sampled from the pool, keeping popularity order.

#### Scenario: Two reloads

- **WHEN** the home is requested twice
- **THEN** each shelf usually shows a different theme and sample, reusing the
  list services' caches for repeated themes

#### Scenario: Thin theme

- **WHEN** a drawn genre and era return fewer than 8 items
- **THEN** the shelf retries without the era, then without the genre, and its
  heading describes the theme it ended up with

### Requirement: A shelf renders the catalog's real cards in a whole-card rail

A shelf SHALL render the same cards the search results use — `AnimeCard` for
anime, `SearchBookCard` for manga and the ranked `SearchSongTile` for anime
themes — in a horizontal rail with previous/next buttons that move one page at a
time and native scrolling with snap points. The rail SHALL be a grid of whole
columns per breakpoint (poster rails 2/3/4/5/6/7, square rails 2/3/4/5/6) so the
last visible card is never cut. The heading SHALL use `SectionHeading`: a faint
kanji backdrop for the genre or theme type (`人気` without one), an accent bar,
an uppercase mono title such as `Popular Romance anime` or `Popular anime
openings`, the era as a chip when present, and a "View all" link to the search
page filtered by the same genre or format and sorted by popularity (the search
URL has no era segment, so the era is not carried over).

#### Scenario: Paging a rail

- **WHEN** a user activates the next button of a shelf
- **THEN** the rail scrolls one full page of whole cards, at every viewport
  width

#### Scenario: View all

- **WHEN** a user follows the "View all" link of a Romance anime shelf
- **THEN** the search page opens filtered by the Romance genre and sorted by
  "Most popular"

### Requirement: Feature blocks show one anime each

The home SHALL include a clear-art spotlight and a feature banner, each built
around one anime drawn per request with the carousel's eligibility (well known,
safe floor) and theme draw (genre ± year window, relaxed when fewer than 6
candidates), from a pool of 24 cached per block and theme. The spotlight
requires a `clearart` asset; the banner requires a banner and a clear logo. The
spotlight SHALL skip the carousel's anime and the banner SHALL skip those and
the spotlight's anime, unless nothing else is left.

- Both are full-width "lead pieces" under their section heading, static, with no
  caption plate.
- The spotlight SHALL show a brand field with diagonals: season chip, title,
  score and members, a three-line synopsis, genres and the Watch / More info
  actions, with the clear art standing on the field's foot. Without clear art
  the poster SHALL take its place.
- The banner ("Recommended") SHALL show the banner as a tilted strip, the clear
  logo over it, the poster (only the poster) and a card with the genres, title,
  facts, synopsis and actions. Without a logo the title is printed in its place;
  without a banner the strip is left out. On phones the card sits under the art.

#### Scenario: Spotlight never repeats the hero

- **WHEN** the carousel shows anime A and the spotlight's drawn pool also
  contains A
- **THEN** the spotlight picks another anime of that pool

### Requirement: The trending dossier is statistic-driven

The home SHALL include a "Trending now" dossier with the #1 record of eight
catalogs, in switcher order: anime (most popular airing anime with a banner,
else most popular overall), manga (most popular publishing manga, else most
popular overall), character (most favorited, with a portrait), music (the anime
pick's first opening), artist (most theme songs on the most popular anime),
studio (most titles among the most popular anime), magazine (most series among
the most popular manga) and staff (most key credits on the most popular anime).
It SHALL be ranked by catalog statistics, not search logs, so it is the same for
every visitor; it SHALL be cached under one key for a long TTL (24 h), and a
dossier missing a failed pick SHALL not be cached. The chosen entry SHALL be
shown open (poster, facts, actions) and the other seven as narrow slices beside
it, a scrolling strip under it on narrow screens. Only the first panel is
server-rendered; the others are loaded once when chosen. Native radio inputs
(click or arrow keys) switch them. Studios SHALL show their logo.

#### Scenario: One pick fails

- **WHEN** the studio query fails
- **THEN** the dossier renders the other seven entries and is not cached

### Requirement: Sections below the hero come in a fixed order

The home SHALL show, below the carousel: a shelf, Continue watching, Spotlight,
a shelf, Recommended, Discord, Trending now, a "More shelves" rule and the other
shelves, then Latest news and the search call to action. Which shelf takes each
place SHALL be drawn per request. A missing block leaves its place empty. Only
Trending now is a raised band. On desktop the first section SHALL overlap the
foot of the carousel.

The preferences SHALL keep hiding and reordering the keyed sections, including
orders saved before this order was fixed. A saved list still in the previous
default order SHALL count as not moved. The Discord invite SHALL stay behind
the section that precedes it, and the "More shelves" rule SHALL be hidden once
sections were moved. The search call to action stays last.

### Requirement: A Discord invite sits between Recommended and Trending now

The home SHALL show "Come talk anime" with a "Join the Discord" link to the
invite the footer uses, without ground, band or border, and a single picture of
three pixel characters on a sofa, in the accent colour, named with their
dialogue: "Best opening ever?", "Easy. Tank!", "You skipped Unravel?!". It is
about 240px tall on desktop and 300px on phones. Without a configured invite the
section SHALL not render.

### Requirement: A search call to action closes the home

The home SHALL end with "Search the whole catalog": a kicker, a two-line title,
a terminal-style prompt that opens the quick search (the same hook as the header
search button; Ctrl K and `/` also work), quick filter chips (Action, Romance,
Fantasy, Slice of Life anime; Openings and Endings) and two browse links
(anime, manga), each to a search page sorted by popularity. On desktop it SHALL
show a tilted wall of eight posters taken from the anime shelves already loaded
(one per anime, no extra query), with the anime poster placeholder in empty
slots. It SHALL be static (no blinking or bounce).

#### Scenario: Prompt opens the quick search

- **WHEN** a user activates the prompt
- **THEN** the quick search dialog opens

#### Scenario: Fewer posters than slots

- **WHEN** the anime shelves hold fewer than eight distinct posters
- **THEN** the remaining wall slots show the anime poster placeholder

### Requirement: Latest news closes the home

With published news, the home SHALL end with a "Latest news" section (up to
three stories and a link to `/news`), streamed after the rest of the page and
outside the sections the preferences reorder. Without published news, or when
the read fails, the section SHALL be absent.

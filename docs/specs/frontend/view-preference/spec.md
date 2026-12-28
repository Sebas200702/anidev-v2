## Purpose

One Grid/List preference decides how every full list of cards is drawn.

## Requirements

### Requirement: One preference drives every list

The preference SHALL be `site.search.view` ("Show lists as" in Settings,
Cards and search), kept in the browser and in the account's settings. Every
full list SHALL offer the switch, on phone too: entity page tabs, each search
catalog, the news listing and the AniParty open rooms. Calendar, manga
chapters, the editor review list and the media gallery have one layout.

#### Scenario: Nothing chosen yet

- **WHEN** no preference is stored, or it is "Default"
- **THEN** each list opens in its own layout: rows for staff, music, credits,
  artist songs and music search; the grid for the rest, news and open rooms
  included

#### Scenario: A choice on any list

- **WHEN** a person picks a view on a list
- **THEN** that page follows it at once, it is stored, and every other list
  opens that way

#### Scenario: Sections without a switch

- **WHEN** an Overview summary or the search "All" page is drawn
- **THEN** it follows the preference and draws no switch

#### Scenario: Cached HTML

- **WHEN** a page is served
- **THEN** both layouts are in the same HTML for everybody, `<html
  data-search-view>` picks one before paint, and images of the hidden layout
  are not downloaded
- **AND** without scripts the default layout shows and the switch is hidden

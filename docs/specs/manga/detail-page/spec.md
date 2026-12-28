# Manga detail page

`/manga/:malId/:slug[/:tab]`. Tabs, in order: Overview, Reading order,
Chapters, Media, Characters, Staff, Related. A tab without data is not listed
and its URL redirects to Overview (Chapters is always listed).

- **Overview:** synopsis, anime adaptation, reading order row, one row of cast
  (6), staff, related. A section without data draws nothing; with none at all,
  one line says there is nothing more about the manga yet.
- **Reading order:** needs two titles. The Overview row links to the tab as
  "Full reading order · N". The tab draws the chain in publication order on the
  shared order list of the anime Watch order (year column, rows); the viewed work reads "Now viewing".
- **Related:** the relation is the last line under each card.
- The information card stays on every tab.
- No closing CTA and no band: the page ends in its last section.

# List loading

## How a list is split

- Every visible list that loads in parts draws 24 items per part by default.
  News draws one lead story on top of them.
- The person picks 12, 24 or 48 (`site.lists.size`) and how the next part
  arrives (`site.lists.loading`): `pages` (default), `more` or `scroll`. Both
  are one global setting.
- The server always renders the part with real page links, so lists work
  without JavaScript. `more` and `scroll` fetch the next page URL and append its
  items (`@components/list-feed`). A failed fetch shows a retry and keeps the
  page links.
- On Back, the parts shown before load again and the scroll position returns,
  unless the person has already acted.

## Order

- Anime episodes: oldest first, or `?order=newest`.
- Manga chapters: newest first, or `?order=oldest`. A page holds exactly one
  part of chapters in the chosen order.

## View variants and edge cache

- The list size and the title language travel in the `anidev-view` cookie
  (`<size>.<romaji|en|ja>`), absent for the default.
- The server draws the size and the titles, so nothing changes after paint.
  Changing the title language on a page drawn in another one reloads it once.
- A page is public only when the cookie and the `?_view=` added at the edge
  agree; otherwise it is `private, no-store`. See
  `docs/runbooks/view-variants-cache.md`.

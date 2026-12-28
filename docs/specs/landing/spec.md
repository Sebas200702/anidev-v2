# Product landing (`/welcome`)

- Public, the same HTML for everybody, edge cached with the home profile, listed
  in the static sitemap, and linked as "What is AniDev?" from the footer, About,
  login and register. The home stays at `/`.
- Section order is fixed: opening, catalog, read, listen, languages, AniParty,
  calendar, news, lists, find, preferences, closing.
- The works shown come from the catalog services and are cached under
  `search:welcome` (`CACHE_VERSIONS.welcome`); their order is drawn again each
  time the page is rebuilt.
- A section without data is not drawn; a failing service only empties its part.
- The opening carousel never advances on its own. Buttons, marks, arrow keys and
  swipe change it; without JavaScript the first work is shown.
- Calendar times are served in Japan time, labelled "JST"; the browser rewrites
  them in the visitor's zone, with the weekday when their date differs.
- Manga appears only as covers from the cached pool, never as pages; the
  landing calls no chapter, page or scraper service. Read draws a collage of
  covers that link to their manga. No cover repeats between it and Languages,
  and the covers change with the shuffle of each rebuild.
- Subtitles, AniParty screens and ticket, and the home screens are illustrations
  drawn over catalog art.

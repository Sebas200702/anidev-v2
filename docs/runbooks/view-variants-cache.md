# Edge cache of list size and title language variants

Pages are drawn with the person's list size (12, 24, 48) and title language
(Romaji, English, Japanese), sent in the `anidev-view` cookie (`<size>.<lang>`,
absent for `24.romaji`). Cloudflare cannot key its cache on a cookie below
Enterprise, so a URL rewrite rule copies the value into the query string.

The origin marks a page public only when the cookie and `?_view=` agree. Without
the rules, pages of a non-default view are `private, no-store`: slower, never
wrong.

## Rules (Rules > Transform Rules > Rewrite URL)

Eight rules, one per value: `12.romaji`, `12.en`, `12.ja`, `24.en`, `24.ja`,
`48.romaji`, `48.en`, `48.ja`. For `48.en`:

- Filter expression:

  ```
  (http.request.method eq "GET" and http.cookie contains "anidev-view=48.en" and not starts_with(http.request.uri.path, "/api/") and not starts_with(http.request.uri.path, "/_astro/") and not starts_with(http.request.uri.path, "/media/"))
  ```

- Path: preserve. Query: rewrite to, dynamic,
  `concat(http.request.uri.query, "&_view=48.en")`.

Check after saving: request a catalog page twice with the cookie and read
`cf-cache-status` (`MISS`, then `HIT`).

These steps have not been tried on the zone yet; confirm the plan's rule limit
and that the expression is accepted.

## Limit

A news correction purges the plain URL only. Variant copies expire by
themselves (news pages: 15 minutes at the edge).

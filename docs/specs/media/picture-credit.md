# Picture credit

The hero picture of a person or artist page shows where it comes from, under
the picture, for the picture actually shown.

- Wikimedia Commons file under a licence: author, licence linked to its text,
  and `Wikimedia Commons` linked to the file page.
- Public domain or CC0: `Wikimedia Commons`, linked when there is a file page.
- Portrait taken from X: `Profile picture from X`, linked to the stored profile.
- No licence and no file page: nothing.

The gallery of a person or artist lists the licensed images below the grid,
like the magazine gallery. Cards, lists and search add no text.

Stored in `license`, `license_url`, `author`, `file_page_url` of `staff_media`
and `artist_media`. They are scraper data: shown as plain text (author cut at
80 characters) and linked only over `https` to `commons.wikimedia.org` or
`creativecommons.org`.

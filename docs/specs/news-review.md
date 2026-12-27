# News review queue

Current behavior of the private queue where drafts become published articles.

## Access

- Editors are the account ids in `NEWS_EDITOR_IDS`. Anonymous accounts never
  are, and an empty list means there is none.
- `/news/review`, `/news/review/:id`, `/news/review/:id/preview` and
  `/api/news/review/**` answer anybody else with the 404 of a missing page,
  before reading the body or a draft.
- Responses are `no-store` and `noindex`, outside sitemap, showcase and edge
  cache. No page links to the queue.

## Queue

Drafts, stories waiting for a draft, published and discarded articles, each
with type, age, sources, number of warnings and writer (model, template or
person). An editor writes the draft of one story or of the next three.

## Review page

Headline, standfirst, paragraphs and subheadings as plain text; warnings beside
their paragraph; facts with their sources; the linked entry (doubtful matches
included) or none; artwork from that entry's catalog images (an opening image
and up to two between paragraphs, none by default; anime and manga only); the
trailer block kept or removed; an optional editor's note; the template as a
collapsed fallback; a preview of the saved article.

Actions: Save, Rewrite with AI, Publish, Unpublish, Discard, Restore.

## Rules

- Only an editor's Publish sets `published`, with `approved_at` and
  `approved_by`. A save that changes the text sets `composed_by = 'person'`.
- Save, publish and status actions carry the version they were based on. A
  stale one is refused and the text stays in the browser.
- Publishing is refused for an empty title or body, a language other than `en`
  or an adult entry. Remaining warnings ask for confirmation.
- The slug does not change after the first publication.
- Rewrite asks before replacing text a person edited or approved.
- Input is plain text with length limits; artwork is accepted only by the id of
  an image of the linked entry.
- Public pages link only entries with confidence 0.9 or higher, and show only
  artwork an editor chose.
- After a change to a public article the Dragonfly entries are cleared and, when
  configured, Cloudflare is purged by URL. A failed purge keeps the change.

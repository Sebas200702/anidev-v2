# News review queue

Current behavior of publishing news: clean drafts publish themselves, a person
sees the doubtful ones.

## Access

- Editors are the account ids in `NEWS_EDITOR_IDS`. Anonymous accounts never
  are, and an empty list means there is none.
- `/news/review`, `/news/review/:id` and `/api/news/review/**` answer anybody else with the 404 of a missing page,
  before reading the body or a draft.
- Responses are `no-store` and `noindex`, outside sitemap, showcase and edge
  cache. No page links to the queue.

## The gate

The composer publishes a new draft by itself only when `NEWS_AUTO_PUBLISH` is
exactly `true` and `newsDoubts` (`@news/utils/news-doubts`) returns nothing.
Any of these is a doubt:

- a check flag, `source-conflict` included, or a template draft;
- type obituary, interview, industry or other;
- no main catalog entry with confidence 0.9 or more, or an adult link;
- no artwork for the opening, a language other than `en`, no headline or text;
- the second reading (`@ai` `checkNewsArticle`, another provider and another
  model family than the writer's) disagrees or could not run;
- a date or number that only a source headline gives, or such a name that the
  linked catalog entry does not hold;
- a link, e-mail address or social handle in the text;
- sources or links that arrived while the draft was written;
- any error while gathering the evidence.

Automatic publication stops at 10 a day (UTC). The decision, the publication
and the stored `doubts` share one transaction, with the story locked. A system
approval has `approved_via = 'system'` and no `approved_by`; a person's has
`approved_via = 'person'`. A rewrite an editor asked for never publishes.

Every new draft gets artwork from its main entry: an opening image and up to two
between paragraphs, the same on every run.

## Review page

`/news/review` lists the drafts, newest first: why each one waits, its text with
the doubted words marked, artwork, facts and source links, with Publish, Edit
and Discard (undone from the toast). Below, the recently published ones, marked
automatic or by a person, with Edit and Unpublish.

Edit (`/news/review/:id`): headline, summary, paragraphs, linked entry and
artwork, with Save and Rewrite with AI.

## Rules

- Save never publishes. A save that changes the text sets
  `composed_by = 'person'`; doubts about words that are gone are dropped.
- Save, publish and status actions carry the version they were based on. A
  stale one is refused and the text stays in the browser.
- Publish also carries a fingerprint of the sources and links shown; if they
  changed, it is refused and the editor reloads.
- Publishing is refused for an empty title or body, a language other than `en`
  or an adult entry. Remaining warnings ask for confirmation.
- Saving a published article obeys the publish rules, warnings included.
- The slug does not change after the first publication.
- Rewrite asks before replacing text a person edited or approved, and never
  replaces a save made after the editor's page was loaded.
- Input is plain text with length limits; artwork is accepted only by the id of
  an image of the linked entry.
- Public pages link only entries with confidence 0.9 or higher.
- After a change to a public article the news caches move to a new generation
  and, when configured, Cloudflare is purged by URL (article, `/news`, its tabs
  and `/`). A failed clear or purge keeps the change and tells the editor.
- Not purged: later list pages and other articles that show it as related.
  Their edge copy expires within 15 minutes (plus 5 of stale serving).

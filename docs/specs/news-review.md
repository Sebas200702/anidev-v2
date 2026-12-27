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

## Facts and their meaning

The scraper stores the headline's event (`events`, `eventWork`, `eventSeason`,
`eventPart`, `eventRelation`, `eventMedium`, `eventName`, `announcedBy`) and the
facts of the page: `cast`, `staff`, `studio`, `songs`, `streaming`, `trailerUrl`
and `dated`, `role|value|subject` entries taken only from sentences that say what
is dated, about that work. A value without a year is `--MM` or `--MM-DD`. No
source sentence is stored. Pages are read on Anime News Network, Anime Corner and
Anmo Sugoi (`NEWS_PAGES=off` stops it; MyAnimeList's terms keep it on its feed).

Every fact is `new`, `background` or `unknown`, by the wording and position of
the sentence, or of the line that introduces its list:

- `new` stays under its own key; the others are `kind|value` entries of
  `background` and `unknown`. `labelled: true` marks a signal read this way; in
  any other signal every value is `unknown` and its event confirms nothing.
- One outlet that calls a value known makes it background for all.
- The catalog entry of the news (not finished, same season) confirms a new value
  it holds and turns an unknown one into background. A finished entry, or one of
  another season, confirms nothing: a value it holds is background.
- Only `new` is told as news. `background` reaches the writer as "Known before,
  not news". `unknown` reaches no model; the review page shows it.

The main claim is what the headline announces: the cast, staff, songs, start date
or streaming that are new, or the event itself with its season, relation, part
and name. When it is missing or not known to be new, no model is called: the
story is stored with the doubt `no-facts`, whose detail names what is missing,
and is composed once a later signal brings it. Business news of a studio is never
written automatically.

The first line of the writer's input and the whole plain template are built from
the values present: a plural needs two, and "sequel", "spin-off" or "new season"
a fact that says it. Lines take 1800 bytes at most, news first, then the context
of a surely linked entry. No outlet name and no headline is sent. Two sources
with different values leave the fact out and raise `source-conflict`, and so does
a studio or start date that our upcoming entry contradicts.

A model draft is flagged for a date no fact gives with that role, another season
number, an outlet named in the text, a background fact told as news (`known`), and
a plural, relation, season or premiere no fact stands behind.

## Scheduled composing

`scripts/news/worker.ts` (`docker/news-composer/`) calls `composePending` every
`NEWS_WORKER_INTERVAL_MINUTES` (30, at least 5), `NEWS_WORKER_LIMIT` (5) drafts
a round, one round at a time across containers. It adds no publishing rule.

## When the facts change

A draft keeps a mark (`read-from`, never shown) of the facts it was written
from. When they change, the automatic run writes an untouched held draft
again, once per change. A draft a person saved, moved or asked to rewrite
(`created_at` differs from `updated_at`) only gets `facts-changed`. A change
while it is being written stops its publication. Only the run nobody asked
for publishes by itself.

No source sentence, the headline included, reaches a model. A premiere and a
broadcast are one start; two days for it are a conflict. A merged event with
`business` is always held.

## The gate

The composer publishes a new draft by itself only when `NEWS_AUTO_PUBLISH` is
exactly `true` and `newsDoubts` (`@news/utils/news-doubts`) returns nothing.
Any of these is a doubt:

- a check flag, `source-conflict` included, or a template draft;
- not enough facts (above);
- type obituary, interview, industry or other, or a merged event `death`;
- no main catalog entry with confidence 0.9 or more, or an adult link;
- no artwork for the opening, a language other than `en`, no headline or text;
- the second reading (`@ai` `checkNewsArticle`, another provider and another
  model family than the writer's) disagrees or could not run; it runs only when
  nothing else holds the draft, the daily limit included;
- a main claim nobody else gives (`unconfirmed`): it needs the same value from
  two outlets, or our catalog's entry of the news holding it. The doubt quotes the
  sentence that tells the claim and names who alone says it;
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

`/news/review` shows a list (thumbnail, title, age, one short reason) with the
tabs Waiting and Published (`?tab=published`), and the selected article beside
it, drawn with the public article components. `/news/review/:id` is that
article; on a phone it fills the screen with a link back to the list. The
opening is shorter than the public one so that the first doubt is in view, and a
phone names that doubt above it, with a jump to the sentence. A draft only a
person may publish says which kind it is (`Obituary: confirm it`).

- Every stored doubt is shown once: beside the first text holding its words,
  marked, with the facts reported and their source links; otherwise in the line
  above the article (`@news/utils/review-doubts`).
- Title, summary and paragraphs are edited in place as plain text; pasted or
  broken lines become one line. The images
  and the linked entry are picked in popovers. Changing the entry clears the
  images; its artwork can be chosen after saving.
- The action bar holds Publish, Rewrite with AI and Discard, or View on site and
  Unpublish. Save appears after a change and Publish is off until then. Leaving
  unsaved text asks first.
- Publish and Unpublish ask; Discard does not. Discard and Unpublish offer Undo.
  After Publish or Discard the next article opens.
- Up and down arrows move in the list.
- Without JavaScript the list and the article can be read; nothing can be sent.

## Stories without facts

Drafts with the doubt `no-facts` sit in a "Not enough facts" group at the end of
Waiting: closed by default, not counted, titled with the source's headline and
marked as the source's words. They leave the queue three days after they were
created; the rows stay. A near-black image does not open a new draft when the
entry has another one. Each marked text has one note, with its reasons merged.

## Rules

- Save never publishes. A save that changes the text sets
  `composed_by = 'person'`; doubts about words that are gone are dropped, and
  so are a missing entry or artwork once one is chosen.
- Save, publish and status actions carry the version they were based on. A
  stale one is refused and the text stays in the browser.
- Publish also carries a fingerprint of the sources and links shown; if they
  changed, it is refused and the editor reloads.
- Publishing is refused for an empty title or body, a language other than `en`
  or an adult entry. Remaining warnings ask for confirmation.
- Saving a published article obeys the publish rules, warnings included.
- The slug does not change after the first publication.
- A rewrite no model answered says so: the toast reads "No model answered:
  plain template written".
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

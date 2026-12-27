# News: facts of the work, catalog links and briefs

Current behavior. The review queue and its gate are in
[`news-review.md`](../news-review.md).

## Facts about the work

Besides the news, the scraper stores `about`: short `kind|value` entries read
from the feed's description or the article, never a sentence.

- Kinds: `author`, `authorOf`, `illustrator`, `publisher`, `imprint`,
  `magazine`, `website`, `started`, `channel`, `episodes`, `lastVolume`,
  `lastChapter`, `ends`, `died`, `age`, `knownFor`. Any other kind, or a value
  without the expected shape, is dropped (`@news/utils/story-input/about`).
- `lastVolume|8` with the event `ending` is "ends with volume 8". A signal of
  before that kept `eventPart: volume 8` is read the same way.
- They reach the writer as `Context:` lines, and as `Also new:` when the news is
  a new manga or novel. A number two sources give differently is left out and
  shown as a conflict.
- A story read on its article pages keeps only how the series ends; the rest of
  its facts are the verified claims.
- `reader` is the version of the scraper's rules. A stored signal read by an
  older one is read again: MyAnimeList from its feed, the others once from their
  page. It keeps its story and its candidates.

## Catalog context

For a linked manga or novel: type, author, magazine, volumes and first anime
adaptation, as catalog lines, never news. The volume count is left out when the
news is the end of the series.

## Candidates

A story without a sure main link may hold `candidates`. The automatic run
(`@news/services/composer/link`) links one when:

- the medium of the news leaves a single candidate, or
- all that remain are one franchise: tied by a relation, or by the same original
  author. A shared title proves nothing.

The link gets confidence 0.85, below the 0.9 of a sure one. The draft is written
with that entry's catalog facts and artwork, but the public page does not show
the entry and `no-entry` always holds the draft, naming it, until an editor
confirms it.

A candidate our catalog does not show, or any other doubt, links nothing and the
`no-entry` doubt names the entries it could be. Candidates the scraper refused
for being of another season are ignored. A person's draft is never linked again.

## Order and briefs

- A story whose event, or the value its headline tells of, is in no signal makes
  no draft and costs no AI call. Without an event it is not even pending; it
  comes back when its facts change. Studio business still waits for a person.
- Pending stories: those with a readable article page or several sources first,
  then the rest; newest first in each group.
- A brief is a story with one sentence of news and fewer than three facts about
  its work. No writer is called: it is stored from the plain template with the
  doubt `no-facts` (kind `brief`), in "Not enough facts" of the queue.
- An untouched draft or brief is written again when what its sources report
  changes. A brief does not replace a model draft whose article page could not
  be read this time.

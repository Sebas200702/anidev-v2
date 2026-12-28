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

- Facts of the printed work (volumes, start, publisher, magazine) are not told
  in news of its anime, nor those of an unnamed spin-off as the original's.

## People

- `deceased` holds whom a source says has died. No claim names them, whichever
  outlet gives it, and the `deceased` doubt always holds the story. News of the
  death itself is told as such.
- Someone is new in a cast only when the page says so: joins, cast as,
  additional, new cast, replaces. Being heard in a trailer is not joining.
- Two people for one role are both left out and shown as a conflict. A voice per
  age (young, adult) is not one.
- At most three known names are told, in one sentence, main roles first.

## The plain template

Every sentence is made from a fact (`story-input/tell`). Labels for the writer
(`Also new:`, `Known before, not news:`) never reach it, nor do catalog lines,
announcement dates, native titles or claims the source does not date. A headline
names two people at most and counts the rest; the text names all of them.

A video is called what a headline calls it (trailer, promotional video, teaser),
else just a video: "Foo gets a new trailer".

The headline is told once, by the template and by a model: a standfirst or a
first sentence with no word of its own is left out (`headline-repeats`). The
standfirst is then the next new fact, or empty.

## Written again

`WRITING_VERSION` (`@news/utils/facts-mark`) is raised with the writer's prompt
or the template. Drafts nobody touched are written again, once; a draft a person
touched stays, without a warning, as its facts are the same.

## Catalog context

For a linked manga or novel: type, author, magazine, volumes and first anime
adaptation, as catalog lines, never news. The volume count is left out when the
news is the end of the series. Entries of one episode are no earlier season, and
a catalog date in the headline or the summary is flagged as an old fact.

An article written from its pages gets the catalog lines of its linked entry
(format, studio, source, earlier seasons, print facts) without cast or staff,
and the premise: whole sentences of our stored synopsis, 400 characters at most,
without its credits. No premise for a placeholder, a spin-off not named as the
entry, or an entry that does not bear the name of the work
(`story-input/premise`). A line that says what a news line says is not sent.
The writer of facts alone reads up to 6,000 bytes, news first. Articles have
200 to 400 words when the material allows.

## Candidates

A story without a sure main link may hold `candidates`. The automatic run
(`@news/services/composer/link`) links one when:

- the news gives a season and one entry says that number in any of its names, or
  the series has exactly that many TV entries: the last one. Or
- only one entry of its kind has the very name of the work, or
- the medium of the news leaves a single candidate, or
- all that remain are one franchise: tied by a relation, or by the same original
  author. A shared title proves nothing.

A link by a title of one word (0.75) counts as one more candidate.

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
  its work, whose pages hold under 500 characters beside the headlines. No
  writer is called: it is stored from the plain template with the doubt
  `no-facts` (kind `brief`), in "Not enough facts" of the queue.
- An untouched draft or brief is written again when what its sources report
  changes. When only our way of writing changed, a brief does not replace a model
  draft whose article page could not be read this time. It does when the facts
  changed, when the draft already holds `facts-changed`, or when a source says
  that somebody it names has died: the old text may be false.
- An outdated draft nobody touched never stays: when no model answers, the plain
  template takes its place. One left with `facts-changed` is taken up again.
- An automatic run makes one request per story, facts and `WRITING_VERSION`,
  noted in Dragonfly for 30 days before the call: the one about its pages, or
  else the writer's. After a run that broke, the template is written instead. A
  rewrite a person asks for always asks.
- Every story with a readable article page and a labelled main claim is read,
  and written, in one request (`@ai/agents/news-author`).
- A failed request about the pages waits 1 h, then 6 h; the third failure is the
  last, and the draft is written from the labelled facts. Meanwhile the story is
  `waiting`: no page is opened and no model asked. An outdated draft does not
  wait. Dragonfly keeps only that count, per text of the pages, never a claim or
  page text.
- A draft a person touched keeps its text. It gets `facts-changed`, and always
  `deceased` when a source calls somebody dead.
- A brief with nothing but its headline tells what the page gives of the work
  without saying since when (cast, premiere date), as plain facts. Without any,
  the headline is all its sources offer.

## Dates of an event

The date of an event is never the date of a season, a premiere or a release. A
draft that says so gets a `date` flag and the writer is asked once more; if it
says so again, the plain template takes its place.

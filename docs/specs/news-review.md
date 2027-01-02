# News review queue

Current behavior of publishing news: a person decides what is published. With
`NEWS_AUTO_PUBLISH=true` clean drafts publish themselves. The system never
discards an article, in either mode.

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

## Reading the sources

A story with a page to read is read on its own pages and written in one request
(`@news/services/source-pages`, `@ai/agents/news-author`), even when its labels
hold no main claim, as with a headline code did not understand: the claim then
comes from the reading. Only business news of a studio with no claim is not read:
it waits for a person and costs no model. When the reading gives no main claim
either, there is no draft (`too-few-facts`). A page that cannot be fetched, a
failed model or a spent quota leaves such a story `waiting`: a fetch is tried
after 1 h and 6 h, and only the third failure ends it as `too-few-facts`. The
pending queue lists first the stories with an event, then those without one that
have a signal on a readable outlet, no article and a signal of the last 7 days.

- Only Anime News Network, Anime Corner and Anmo Sugoi, two pages at most:
  HTTPS, robots.txt and host checked on every hop, a public address that is the
  one connected to, 15 s, 1.5 MB, one request per host every 3 s.
  `NEWS_PAGES=off` stops it. Page text stays in memory for one draft; it is
  never stored, cached, logged or put in an error.
- The mapper (`@news/mappers/source-page`) keeps the visible text of the article
  as numbered paragraphs, 7,200 characters for all pages with their marks, a
  paragraph two pages share only once: no hidden elements,
  comments, attributes, credits, related stories or comments of the staff.
  A paragraph that gives orders to a model (`@news/utils/model-orders`) is left
  out and the story gets the doubt `orders`.
- Code calls `read_source` for the pages and adds our catalog lines (`C1`...),
  1,500 bytes at most. The pages are public articles, so a
  provider that trains on its input may get them; user data is never sent. See
  "Who does each job". The `@lib/ai` runner rotates
  when one fails, is limited or answers badly, inside 240 s.
- The answer holds up to 10 claims, one line each,
  `new|kind|value|extras|S1P2|"quote"`, the main one first (a malformed line is
  dropped; `new_episode` for `new-episode` is not, nor a place and quote written
  as the extras `place=` and `quote=`), and the article, each paragraph with the
  places it rests on. A place mark left in the text ("(S1P2)", "[S1P2, C1]")
  goes by code.
- Code keeps a claim only if the quote stands in that paragraph and holds the
  value (`@news/utils/source-claims`). A quote cut with "..." holds only when
  every part has three words or more, all stand in that order in one paragraph
  and one holds the value; doubt is judged on the whole span. A year the quote
  lacks is removed. What
  no paragraph announces, or says was known, is background. Quotes are discarded.
  A cast list ("Name as Role" or "Name plays Role" lines) is new when the
  headline announces cast and its opening line, or the one before an embed, does
  too; a list of the earlier cast ("stars", "returning") stays listed.
- `new-episode` is a special or extra episode announced, not a weekly one: its
  value is the episode's title and its work the series. Another claim counts
  only from the paragraph that announces it, or one that names the episode. A
  sentence of the article that gives a name, number, day, credit or broadcast
  found only in other paragraphs is removed (`episodeReader`), unless it names
  the other episode and its paragraph says so, or it is background of the series.
  The run of the series may be told with another word for its broadcast.
- When the headline announces one new episode and its paragraph names one title,
  paragraphs about another episode that ran are emptied before the author reads
  the page (`utils/past-team/episode`); their numbers stay, and the length asked
  follows what is left. Checks and readers see the whole page. In doubt a
  paragraph stays.
- When the headline or the opening surely announces one cour or part of a season
  ("Cour 2", "second half"), a sentence that gives it a channel, stream, dub,
  song, cast or premiere found only in what the page tells of another part is
  removed (`source-claims/part-article`); if only its closing channels are, they
  go and the news stays. Told as of the other part, it stays. Claims quoted from
  there are dropped, and paragraphs that tell only how that season ran are
  emptied for the author (`utils/past-team/part`). A part already on air, pages
  that name different parts, or a part named only as background change nothing.
- On such a page, when the author gave no usable main claim, code builds the
  `new-episode` claim from the page (`source-claims/announced-episode`) and
  checks it like any other. A main claim of another new event is left alone.
- A claim line in another form is read when it has one possible reading
  (`news-author/claim-forms`): list marks, bold, JSON, other quotes or none, the
  quote before its place, `[S1 P2]`, or `P2` with one source. Every check on the
  value and the quote stays.
- Code also reads the listed credits itself ("Director: X", "X as Y", "anime by
  X Animation"), so the gate does not depend on which ones the model returned.
- Time counted from today ("this year", "soon", "recently", "upcoming", "now")
  is cut, or held, unless a verified date makes it true on the day of writing.
- A dated sentence on the work that names no person, with its year and names in
  one paragraph of a page, needs no line about a person.
- A sentence that gives a present or new role to somebody a page calls dead is
  cut. The doubt `deceased` holds a draft that names such a person, or speaks of
  a role a page ties to the death.
- A number in words is no flag when the article or the page lists that many.
- Word flags of an article read from pages are judged again against the cited
  paragraphs: what stands there, a piece of a date already flagged, a repeat or
  a title is dropped; `known` stays only where old news is told as new. A
  pronoun no page uses for the person is flagged `phrase`.
- The whole sentence of the quote is judged: one that denies, doubts, asks or
  sets a condition verifies nothing. `about` must stand on the page, and a role,
  artist, region or relation in that sentence; a date or a side claim whose
  `about` does not is dropped.
- A role is kept only when the sentence gives it to that very person
  ("Director: X; Script: Y" gives one to each); when it gives it to another, or
  says it is a former one, the claim is dropped. A staff role that is no job is
  left out.
- The main claim is confirmed only on a page about the work: its headline, its
  first three paragraphs or the quoted one name it, by any title code knows.
- Verified claims replace the labelled facts and confirm the main claim without
  a second outlet. Where they contradict the labelled facts or the catalog, the
  story gets `source-conflict`. How new the labels or the catalog call a value
  no longer matters once a page was read.
- The headline and the lead are never filtered out. The main claim must be the
  headline's; otherwise the article is kept for a person as `unconfirmed`, and
  the news is what the outlets' labels agree on, not the first claim left.
- A claim is new, known before (the page says so) or only listed (`Context:`).
- `unsupported` holds hard data, not ordinary prose
  (`@news/utils/source-claims`). A body sentence or heading has it when it
  holds an event word (joins, sequel, final, delayed, returns, died, an award,
  an arrest...) that no new claim, event or news line backs; a background line
  or a page paragraph backs it only when it names everything the sentence
  names, and never "joins". It also has it when it opens with a name nothing
  given holds, or tells of somebody as joining, announced, revealed or new whom
  no new claim or news line names. A heading may name nothing that is not
  given. Numbers, dates, quotes and roles stay with the check flags.
- Sentences about people are denied by default
  (`@news/utils/source-claims/people`). A sentence that names a person, or
  points at one ("the director", "the veteran", "he"), may say only what a
  claim, a news line or a catalog line that names that same person says, and
  ordinary words of a closed list. A role or job needs a line that ties it to
  that person. What only a page paragraph says never counts. Anything else is
  `unsupported`. A capitalized name that is no title, studio, service, outlet
  or character of our own premise counts as a person. Sentences that tell the
  premise are free of this.
- A negation or an end about a person (not, no longer, never, without, former)
  that no line of that person holds keeps the draft whole for a person.
- Grave words about people (death, illness, arrest, custody, accusation, crime,
  assault, abuse, fraud, plagiarism, suicide, dismissal, resignation, marriage,
  divorce, retirement, hiatus...) are the second line: only the story's event,
  or a news line that names the same person, backs them. A sentence of the plot
  may hold one only when our premise holds one of that family. Otherwise it is
  `unsupported` and nothing is pruned: the draft is held whole.
- Words of the work's title, the subject or an event name back nothing: they
  are taken out of the sentence and of the lines alike.
- The headline keeps the strict check: it names a verified value and holds
  nothing beside such values but the ordinary words of the news and the words
  of the writer's lines and the pages. Its event words need a claim or a news
  line.
- The article of the reading is the draft. Without a verified main claim it is
  `unconfirmed` and never publishes itself. The
  names, numbers and dates of a paragraph are checked against the places it
  cites (none valid: flag `no-fact`), those of the headline and standfirst
  against everything given. Sentences with eight words in a row equal to a page
  or the premise, names and dates apart, and sentences code finds another
  problem in, go to the news editor first (see "The newsroom"). When four or
  more sentences and 40 % of the body are copied, the next author model is asked
  again, told so, and the draft with the smaller copied part is kept
  (`services/composer/own-words`). A body sentence that stays copied is not cut:
  it carries the flag `copied`, which blocks for a person and holds automatic
  publication.
- What code proves false against the page or the catalog is removed: a wrong
  date, a value the catalog contradicts, a present part for the dead; so is a
  copied headline, standfirst or subheading. The reviewer sees each one and why
  (`cut`), but for words of a page. Anything else wrong after the edit stays,
  flagged: time counted from today (`time`), first-person words (`speech`), a
  sentence that refers to a removed one (`leans`), filler (`filler`), a copy
  (`copied`). A headline that may not stand becomes the template's. A removed
  premiere date is flagged, and so is a removed main claim.
- What only spoke of a removed sentence goes with it ("All staff members...",
  "Both songs..."), an "also" after a cut is dropped, and a paragraph left with
  one sentence joins its neighbour (`services/composer/orphans`).
- A summary that is false, that the readers do not find or that repeats a body
  sentence is not kept; when only some of its sentences are wrong, the others
  stay if they tell the news. Code writes one from the verified facts, else takes
  a sentence up from the body (`services/composer/summary`). Either must name the
  work and give the main claim or its date, never a staff list, plot, history or
  licence (`main-news`). Once the readers are done the read sentence comes first,
  and one of the facts carries the doubt `unread` (`summary-read`). While the
  claim is unconfirmed, a fact serves only when a body sentence both readers found
  gives the same news, season, part and date. A model draft
  without any gets the doubt `empty`, which holds it until a person writes one.
- A bare day ("April 1") takes its year from the date of its page, in the summary
  as in the body; any other year is a wrong date.
- When fewer than two sentences stay, or more than a third of the body fell and
  what is left is under 60 words or lost the main claim, the next author is
  asked. The last answer is stored however short, and says so; only when no
  sentence of it is true is there no article.
- A month the page only calls a season is that season. A quote may stand on a
  line of the list the named paragraph opens, and a word the page doubles is
  quoted once. "The previously announced Foo anime" names the work, not old
  news. A trailer's value may stand anywhere on its page; the work is never a
  cast or staff name.
- A page keeps its short credit lines ("Music: ...") and what a colon after
  "story" or "describes" announces. The author is
  asked for a length the pages can fill: from their words of fact, comments
  apart, at most 300 to 400, and none below 150 words. A length or a rank ("brief", "major",
  "popular"...) no cited place gives is flagged `phrase`.
- A plain draft under 40 words is not stored while its pages can be read again:
  it counts as a failed request, and is stored after the third, unless it has
  under 15 words: then the story waits without an article. The template of a
  death tells what the person was (as the headline says), the date, the age and
  the known works the sources give.
- Without a readable page, or after the third failed request, the writer works
  from the facts: Gemini, then Groq, then Cloudflare, then any other text
  provider, inside 60 s; then the plain template.

Without a readable page or an answer, or when the answer verifies no news, the
labelled facts
are used as below and the story always waits for a person.

### Sentences the pages do not word

Every sentence of a draft that no page says by itself (`standsOn`) is open, a
calm line about the plot too. Two things are asked of it, apart:

- Code (`@news/utils/support`) looks for a reason against it: a name, number,
  date or event of no place (`absent`), something given to a person that no line
  gives that very person (`person`), a date of something else (`date`), a
  negation or a plan that differs (`denied`, `hedge`), a death, health or
  conduct (`grave`), a time that is not the page's (`time`). A page and a
  sentence are cut in the same clauses. A bare day has the year nearest to its
  page, a list told line by line is counted, and one more hedge does no harm.
  Code never says a sentence is true.
- The checker answers for each: its places, the words it lacks and a verdict.
  "Supported" counts only when its places share the words of the sentence, hold
  each full date it gives, and it lacks none. The date of a past "on Sunday" is
  worked out for it from the day of the page. The words it returns are kept only
  when the sentence holds them, so nothing of a page comes back. When all it
  misses is a number or date its own places give, the sentence is a detail, not
  an accusation. gpt-oss-20b and Gemma are never asked: the first called most
  known false sentences supported, the second timed out.

What both say (`services/composer/verdicts`):

| Readers           | Code                 | The editor sees                             | May publish itself |
| ----------------- | -------------------- | ------------------------------------------- | ------------------ |
| both found        | nothing it can prove | nothing                                     | yes                |
| both found        | a veto, or old news  | a detail with its place                     | no                 |
| not found         | any                  | an alert with the words it lacks            | no                 |
| only one, unclear | any                  | a detail                                    | no                 |
| did not run       | any reason           | that nobody checked it yet, and each reason | no                 |

A sentence nobody found that is `grave` or `denied` is an alert; the other
reasons are details. To publish itself a draft needs an explicit "supported",
with places that hold it, for every sentence, the headline and the standfirst,
those a page says word for word included; text changed after the reading does
not publish. Direction words (`before`, `after`, `from`, `to`, `by`) must stand
beside the same word on the page.

The name, number, date and `known` flags of a found sentence go. Both readers are
asked about every sentence of a model draft, whoever will decide on it, unless a
person decides whatever they say (`for-a-person`): its type or event, a death,
health or crime, a page that gives orders, or, with the switch on, a main claim
not confirmed. Such a draft says `no-reading`, no later round reads it, and
"Check changes" still does. When
they do not answer, the draft is stored with `no-reading` ("Nobody has checked it
yet") and each reason code knows.

### Background from the catalog

The researcher is off (`RESEARCHER_ON` in `utils/newsroom/plan`) until a
measurement shows a benefit; the code stays. When on, it runs only when our own
lines lack what the news asks for, tries two models at most, and gets no page
text. `checkFacts` reads
birth and death dates, authors, adaptations and studios in the finished text: a
value the catalog contradicts goes to the editor or is cut.

## The main claim and the draft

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
a studio or start date that our upcoming entry contradicts, unless the page
tells our date as another start (streaming before television).

A model draft is flagged for a date no fact gives with that role, another season
number, an outlet named in the text, a background fact told as news (`known`), and
a plural, relation, season or premiere no fact stands behind.

## Scheduled composing

`scripts/news/worker.ts` (`docker/news-composer/`) calls `composePending` every
`NEWS_WORKER_INTERVAL_MINUTES` (30, at least 5), `NEWS_WORKER_LIMIT` (5) drafts
a round, one round at a time across containers. Between two stories of a round
the composer waits until 60 s after the last page request, so each finds a fresh
minute of the first model; the wait holds no story lock, and a story composed by
hand never waits.

### Held drafts judged again

Before new stories, with the switch on or off, a round reads the stored drafts
with something nobody checked, of any age: a draft nobody read (`no-reading`,
but for one a person decides on anyway),
rewritten with the button or written by a person included; a draft with changed
text that is not checked; and an untouched model draft (never saved, moved or
rewritten) the daily limit stopped. Only an untouched one may publish. A text a
person changed gets marks on those sentences and nothing else.

No model writes it again. Two readers compare the stored text with today's pages
(`services/composer/held-judge`), and their answers replace `no-reading`: the
text and its dates stay, its flags and doubts change. What the writing found and
no reading can settle stays (`unconfirmed`, `headline`, `sources-changed`,
`facts-changed`, `orders`, `cut`, `auto-off`...). So a draft written with the
switch off never publishes itself later. With the switch on, one left with no
doubt publishes, only while its pages and facts are those it was written from. A
save made meanwhile wins. The decision and the publication share one
transaction, with the story locked.

It is tried 1 h after the draft, then every 6 h while no reader answers, noted in
Dragonfly before a model is asked; without Dragonfly nothing is asked. Readers
out of quota end the reads of that round, and that draft waits an hour. No answer
leaves the row as it was. With the switch on nothing is asked at the daily limit.
A round reads at most `NEWS_WORKER_LIMIT` drafts.

The reading of the pages is no different: when it ends for lack of quota or
provider, it waits an hour without counting one of its three failures, until
that has lasted 3 days.

### Stories with too little to write from

A story without an article skipped as `too-few-facts` leaves the queue for 30
days, or until its facts or links change, so it does not hold a place in the
rounds.

## When the facts change

A draft keeps a mark (`read-from`, never shown) of the facts it was written
from. When they change, the automatic run adds `facts-changed`, once per change,
and `deceased` when a source calls somebody dead. It never writes over a stored
article, touched or not: only Rewrite does. A change while an article is being
written stops its publication. Only the run nobody asked for publishes by itself.

No source sentence, the headline included, reaches the writer. A premiere and a
broadcast are one start; two days for it are a conflict. A merged event with
`business` is always held.

## The gate

The composer publishes a new draft by itself only when `NEWS_AUTO_PUBLISH` is
exactly `true` and `newsDoubts` (`@news/utils/news-doubts`) returns nothing.
Any of these is a doubt:

- a check flag, `source-conflict` included, or a template draft;
- not enough facts (above);
- type obituary, interview, industry or other, or a story about a death, health
  or crime (below);
- no main catalog entry with confidence 0.9 or more, or an adult link;
- no artwork for the opening, a language other than `en`, no headline or text;
- one of the two readers (`@ai` `checkNewsArticle`) does not find a sentence, or
  could not run (`no-reading`);
- a source page that gives orders to a model (`orders`), or a headline or
  sentence that is open and not cleared (`unsupported`, see "Sentences the
  pages do not word");
- a main claim no model read and code verified on a source page
  (`unconfirmed`). The doubt quotes the sentence that tells the claim; when the
  headline itself stands on the page it is a note, which still holds the draft;
- a link, e-mail address or social handle in the text;
- sources or links that arrived while the draft was written;
- any error while gathering the evidence.

`auto-off`, `checked`, `cut` and `read-from` are notes beside the doubts.

### The run nobody reviews

The user decides what is published until they say what may be automatic.

**With `NEWS_AUTO_PUBLISH` not exactly `true`** (the default) the system
publishes nothing and discards nothing:

- Every written article is stored as a draft in Waiting, whatever its topic, its
  age or what the checks say.
- Nothing but a repeated sentence goes from the text in silence. Else only what
  code proves false is removed
  (`services/composer/trim`), and shown as a detail. What code only doubts stays
  in the text, marked; it goes once to the editor only when the article would not
  stand without it.
- A sentence of the body that a reader did not find, and no editor repaired, goes
  and is listed as removed (`services/composer/unfound`). A found one after it
  goes too only when it cannot be understood alone: a pronoun, `these`, `the film`
  or a part of a name that only the removed one gave (`services/composer/leans`).
  It stays, marked, when it tells the main news or when under two sentences or
  40 words would be left. What the system would have held the draft for is
  recorded as before.
- The readers inform: "Both checks agree with the sources" (`checked`), "Nobody
  has checked it yet" (`no-reading`), or the marked sentences. Without quota the
  next rounds read the same stored text (see "Held drafts judged again").
- A stored draft is never written again, unless an editor presses Rewrite.

**With `NEWS_AUTO_PUBLISH=true`** a draft both readers support publishes. What
cannot stays in Waiting too, with the reason:

- A story about a death, health or crime is not published by the system: its
  type or event, a headline of any source, or our own headline tells it
  (`services/composer/sensitive`). It is written, not read, and waits: "Not
  published: the story is about a death".
- One grave sentence about somebody real inside another story
  (`utils/support/sensitive`) is removed, backed by a page or not, with what
  leans on it (`lighten`); the rest publishes if it passes. When the article
  cannot do without it, it waits whole. The title of a work is not one, nor is
  the plot: of our premise, or of a page (`page-plot`), from where a paragraph
  opens a synopsis up to its first sentence with a date, a trade or work on the
  series. A name is a character when the pages have it in that plot alone and
  never as a credit.
- What fails after the edit is removed with whatever leans on it, by the limits
  below, and shown in `cut`; when too little would stay, the draft waits whole.
- A link under 0.9 or unclear candidates do not stop it: the entry is left out
  with its facts, pictures and lists (`sure-links`), and the row keeps a
  `no-entry` note. An adult main link holds it. Missing artwork does not; artwork
  that fails to load does.
- At the daily limit nothing new is written.

In both modes:

- Two readers of different families (`two-readers`), neither the author's nor
  the editor's, answer for every sentence, the headline and the summary. Both
  come from one pool: the first takes turns, the second is the next one after
  it. The second is asked only what the first supports. Both must say
  `supported` with places that hold the sentence. No answer, an unclear one or a
  failed request never publishes.
- Code vetoes what it can prove (`open`, `vetoed`): a name, number or date
  absent from pages and catalog; a denial; a lost hedge or changed time; a grave
  fact. No reader overrides it. That code does not recognize the pairing of a
  person and a job is no veto: both readers decide.
- What fails is removed when the article stands without it. Else it goes once to
  the editor with the lines of the page it needs (`repair`), through the code
  checks, and both readers read the new sentences and those left unclear. Nothing
  is repaired beside a copy that stayed, which holds the draft anyway, or after a
  second author.
  When nobody can read them, the draft says `no-reading`.
- A phrase that counts time from today goes by code (`timeless`) when its
  sentence stands without it; else the editor takes it out. A date the editor
  writes must stand in the sentence or in the paragraph of the page nearest to
  it (`utils/added-dates`), or in the catalog value it was told.
- A headline with the words of an outlet's in the same order, four or more,
  goes to the editor; if it still repeats it, the template's takes its place
  (`utils/headline-copied`). A full stop at its end is removed.
- A title a model wrote has at most 100 characters and names its work, by any of
  its names, the head of one before its subtitle, or the event
  (`services/composer/headline`). A head of one everyday word names nothing. A
  death is named by who died: no work is asked and code never retitles it. The
  editor is told of a problem, and a rewrite is refused only for a problem the
  title did not have. Before the readers see the draft, a title that still fails
  gives way to the template's, if that one passes; else it stays. It also stays
  when the reading of the page was not accepted, or when it is a grave title of
  ours, since that holds the draft whole. Text a person wrote is never touched.
- After the last change by a model, and before the doubts are computed, a
  sentence of the body goes when one earlier sentence of the body has its words
  in the same order with nothing between (`utils/headline-repeats`). Only
  articles and words like "series", "title" or "it" do not count, and a sentence
  stays when the earlier one denies, doubts or only plans what it states. In
  doubt it stays. Code removes it although nothing false is in it, and no note
  says so.
- A page request that fails is tried after 1 h and 6 h; then the plain draft is
  stored. A spent quota waits an hour each time, up to 3 days. Reasons are logged
  as codes, never text.
- A person's article, a published one and a discarded one are never touched.

The limits of a removal (`@news/utils/prune-draft`): with a sentence goes every
one after it until another names the work or a person, or a heading starts anew.
A doubtful summary is replaced as above; a headline code doubts becomes the template's, if
that passes the same checks. The draft stays whole when a sentence telling the
main claim would fall, more than a third of the body, or all but one sentence;
when under 120 words would stay of pages with 150 or more; when no template
headline passes; or without a confirmed main claim. A template draft is
`unsupported` only for grave words.

Automatic publication stops at 10 a day (UTC). The decision, the publication
and the stored `doubts` share one transaction, with the story locked. A system
approval has `approved_via = 'system'` and no `approved_by`; a person's has
`approved_via = 'person'`. A rewrite an editor asked for never publishes.

Every new draft gets artwork from its main entry, the same on every run: an
opening image and, between paragraphs, one inline image for every two of them,
four at most, never the same file or the same art twice (a difference hash of
its first eight images), banners and backgrounds first. A banner or
background that is a bare logo (half of it one colour and hardly any colour
else) or one flat colour is left out while another picture is there. Only
images of that entry: one of a related manga or anime is not allowed.

It also gets `catalog` blocks (`@news/utils/illustrate`), added after the text
so that no doubt moves: first those that fit the news (synopsis for a new work,
premiere or season, seasons for a new season or a sequel, cast, staff or songs
for news of them), then the cast, staff and songs of the entry whatever the
news. These three need the entry to be the season of the news
(`isSeasonOfNews`): the lists of an earlier season never stand for a new one. A
block is added only when the
entry holds the data, never a list that gives a role, a theme slot or a date
otherwise than the news. No model writes them. None is added while the main entry
is below 0.9, or when a headline tells of a live-action work, a game or a stage
show (`@news/utils/other-medium`), which our catalog does not hold. Confirming the
entry later adds none by itself; a rewrite does.

The article and review pages read their rows when they draw
(`@news/services/news-sections`), only for a body with such a block: names as
"Given Surname", each row linked to its page with its picture, a person with
two roles once with both. A person the
sources say has died is left out of the lists, and an obituary has no list of
people. A failed or empty read leaves the block out. The public page shows them
for its sure main entry. Review also shows the lists and the artwork of a
suggested one, saying that readers see them once it is confirmed; the art
picker offers that entry's images, Save accepts them while the entry waits,
and confirming it keeps them. Only choosing another entry drops them. Of a
character with several Japanese voices the list names the one the sources
name, or none; the model then gets no cast line for that character. Every
holder of a staff role is given, up to three. In review a block can be removed,
and Save takes it out.

### Linking by the name of the work

When a story has no sure entry, one whose title or synonym is the name of the
work, ignoring spaces, case and punctuation, is chosen if it is the only one of
the kind the news speaks of. The name is tried as written and then without a
leading possessive ("Kyoto Animation's RuriDragon"); a studio's name links
nothing. Such a link stays below a sure one (0.85): the entry illustrates the
draft and `no-entry` holds it until an editor confirms.

## Changed text

- Saving marks every new or changed sentence, headline and summary as not
  checked (`unsupported`, kind `unchecked`): it is underlined, shown as a detail
  and never blocks. The alerts about the replaced words are dropped; untouched
  sentences keep their verdict, and so does what is said of words the article
  never had (a disagreement of the sources, a missing fact).
- "Check changes" asks the two readers about the marked text only (all of it for
  a draft with `no-reading`), spending `rl:news-ai:<editor>`. It writes the
  alerts and nothing else: not the text, not the version. It is off while there
  are unsaved changes. If nobody answers it says so and the next round tries
  again.

## Publishing with open alerts

- The server computes the blocking alerts of the stored version. With any, a
  publish is refused (`409 confirm-alerts`) until the request carries the digest
  of that version and its alerts; the page shows them and asks once. Nothing is
  forbidden by this. A change of the alerts asks again.
- The source pages are read again (about 5 s in all) and compared, page by page,
  with the first reading since the text was last written or rewritten, so a
  later check does not hide a change. A changed or gone page is part of the same
  question. A page that does not answer
  never blocks and is recorded as not checked.

## History

`news_article_event` is append only: no code updates or deletes a row, and each
event is written in the transaction of the change it records (a note that the
facts changed is a system `read` without evidence). It keeps who
(`system`, or a person; the account id is cleared when the account is deleted),
when, the kind (`written`, `rewritten`, `read`, `edited`, `published`,
`unpublished`, `discarded`, `restored`), the text when it changed, the doubts
and flags then, and `details`: the models by role, the alerts a publish was
confirmed with, the sources that changed, `would_publish`, and the evidence of a
reading (per sentence, what each reader answered and the URL and paragraph
number it pointed at; per page, URL, time and hash; never page text). Paragraph
numbers are those of the page as we parse it. Articles from before this have no
events. An article with events cannot be deleted.

The review page lists the history of the selected article, and one line sums
what the system would have published against what was decided: "Would have
published 12 · you published 9 as is, edited 2, discarded 1", over the last 200
decisions. `would_publish` is the automatic gate asked with the switch taken as
on, on the text as the model wrote it; nothing is published by it.

## Review page

`/news/review` shows a list (thumbnail, title, age, one short reason) with the
tabs Waiting and Published (`?tab=published`), and the selected article beside
it, drawn with the public article components. `/news/review/:id` is that
article; on a phone it fills the screen with a link back to the list. The
opening is shorter than the public one so that the first doubt is in view, and a
phone names that doubt above it, with a jump to the sentence. A draft only a
person may publish says which kind it is (`Obituary: confirm it`).

- Every stored doubt is reachable, one alert per sentence
  (`@news/services/review-pages/alerts`): the words in doubt go under the alert
  of their sentence, and only the facts about that sentence are beside it.
- A sentence has one heading, the most serious of its doubts, with the words
  to look at in one line under it. A date that a reported date holds is not
  called missing and does not block.
- Blocking alerts are open and their sentence is underlined: every obituary and
  other news only a person publishes, a basic draft, a catalog entry to
  confirm, a death (first, naming the person, their sentence underlined; a
  detail when the text itself calls that person late or dead), a disagreement, a false or old date, an unverified main claim (also an
  unmatched headline), a failed second reading, no reading at all, a grave or
  denied sentence nobody found, a copied one and what stops the text itself.
  The rest are details, behind "N details to check" (a native `details`).
- Articles with nothing left to look at come first in Waiting, then those with
  details only, then those with an alert; newest first in each.
- The line above the article counts both ("Nothing serious found · N details to
  check" when none blocks) and the queue label is read from the same rules
  (`@news/utils/review-doubts`): it is "Ready to publish" only when there is
  neither. This order is for the screen only; the publishing gate does not use
  it. A missing entry is a detail when the story offers none.
- "Only one source" is said only when one outlet reported the story; otherwise
  "Main fact not verified".
- A `catalog` block is removed with its checkbox; Save keeps the others.
- Title, summary and paragraphs are edited in place as plain text; pasted or
  broken lines become one line. The images
  and the linked entry are picked in popovers. Changing the entry clears the
  images; its artwork can be chosen after saving.
- The action bar holds Publish, Rewrite with AI and Discard, or View on site and
  Unpublish. Save appears after a change and Publish is off until then. Leaving
  unsaved text asks first.
- Publish and Unpublish ask (with blocking alerts, the list of them is the one
  question); Discard does not. Discard and Unpublish offer Undo.
  After Publish or Discard the next article opens.
- Up and down arrows move in the list.
- Without JavaScript the list and the article can be read; nothing can be sent.

## Stories without facts

Drafts with the doubt `no-facts` sit in a "Not enough facts" group at the end of
Waiting: closed by default, not counted, titled with the source's headline and
marked as the source's words. Nothing leaves the queue by itself. A near-black image does not open a new draft when the
entry has another one. Each sentence has one alert, with its reasons merged.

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

## Catalog entry

- A story whose entry the scraper did not choose is looked up by whole name
  with the catalog tools (`services/subject-lookup`), which keep the parental
  floor. Case, marks, word order and long vowels are ignored; a part of a name
  never matches.
- News about a person (a death, or person facts): one match with the age at
  death of its birth date, or a known work in its credits, is a sure link; one
  with neither is a suggestion; several are unclear.
- Work news with no candidates: title or synonym in anime and manga, only as a
  suggestion, chosen by the same rules as candidates.
- "Choose entry" searches anime, manga and people; the chosen one becomes the
  main link even if the story had none. The server refuses an entry that is
  missing or under the parental floor.
- A person shows their portrait, and an obituary lists up to six known works,
  those the news names first. Nothing is stored for that list.

## The newsroom

Code coordinates; no model decides the order. `utils/newsroom` (`planSteps`)
says which agents a story needs and why not the others; the worker log has, per
article, the agents that ran with their requests, tokens and count of changes,
and those skipped with a reason code. The author's step counts the claim lines
that could not be read (`dropped`: `fields`, `kind`, `place`, `quote`, `extras`,
`value`); a story skipped as `too-few-facts` after a reading is logged too, and
its result carries the same counts. No text is logged.

- **Catalog, by code.** The linked entry, and for a death without one the one
  person `findSubject` (`services/subject-lookup`) answers as `sure`, are read
  before the request. Their lines are background the checks accept; the author has no tool, so the pages are sent once.
- **Author.** One request: claims and article, with the rule of its kind of
  news only.
- **Editor.** Only when code marked a sentence: copied, time counted from
  today, a season or year the pages do not give for that event, attribution lost, a guessed pronoun, a
  dead person given a present part, an event date told as a premiere. One
  request with those sentences, their reasons and the facts they need. A fix is kept when code finds no
  problem in it and it says the same; with a copy among them it goes
  to gpt-oss-120b. There is no second round: what is still copied is flagged. A wrong date that stays is cut; a sentence that only fills
  (stock phrase, no name or number) is flagged. At most two runs an article: one for each author, or
  one more for what the readers reject. With each agent answering at once a story takes three requests (author and readers), four with
  an edit, and seven at most (author, edit, readers, repair, readers of what
  changed). All agents together have ten requests an article, counted as requests to a
  provider (`requests` of the result), not as models tried; two are kept for
  the readers.
- **Checker.** Two of them for every model draft: see "The run nobody reviews".
- **Who does each job** (`@ai/agents/news-reader`). The pool takes turns to go
  first, by a counter in Dragonfly (0 without it); the reserve follows, in
  order. A spent or cooling model is skipped.

  | Job          | Pool                                             | Reserve          |
  | ------------ | ------------------------------------------------ | ---------------- |
  | Author       | gpt-oss-120b on Groq, on Cloudflare              | Mistral, Gemini  |
  | Editor       | gpt-oss-20b, gpt-oss-120b (Groq)                 | none             |
  | Both readers | Gemini, Mistral, GLM, Cohere, Gemma (OpenRouter) | Gemma (Requesty) |

  Families are left out before turning; Gemini and Gemma are one. NVIDIA (its
  terms ban personal data), Kilo (unknown model) and OVHcloud (1,000
  characters) never get a page. Authors and editors stop at half of a daily or
  monthly limit, readers at 0.4, so image search keeps its part of Gemini.
- **Researcher.** Off, see "Background from the catalog".

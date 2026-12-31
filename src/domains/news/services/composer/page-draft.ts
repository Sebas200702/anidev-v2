/**
 * The article of a reading as a draft, or `null` when it may not be used.
 *
 * @module domains/news/services/composer/page-draft
 */
import { checkPageArticle, toModelDraft } from '@news/mappers/news-draft'
import { rightCast, rightYears, slipIn } from '@news/utils/fact-slips'
import type { NewsDraft } from '@news/types'
import { episodeReader, OTHER_EPISODE } from '@news/utils/source-claims'
import type { StoryInput } from '@news/utils/story-input'
import { withYears } from '@news/utils/support'
import { logger } from '@utils/logger-util'
import type { PageDraft, StorySources } from './sources'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { lostSources } from './attributed'
import { checkBackground } from './background'
import { guessedPronouns } from './pronouns'
import { editArticle } from './editor'
import { settleFlags } from './settle'
import { timeless } from './timeless'
import { trimArticle } from './trim'
import { sourcesOf } from './page-texts'
import { placesOf } from './places'
import { plannedReader } from './planned'
import { namesOf } from './names'

/** `S1P2` of a page, `C1` of the catalog lines. */
const citedBy = (
  places: string[],
  { pages }: StorySources,
  catalog: PageDraft['catalog']
): string =>
  places
    .map((id) => {
      const [, page, at, line] = /^S(\d+)P(\d+)$|^C(\d+)$/.exec(id) ?? []
      if (line) return catalog[Number(line) - 1]?.text ?? ''
      const found = pages.find(({ number }) => number === Number(page))
      return found?.paragraphs[Number(at) - 1] ?? ''
    })
    .join('\n')

const datedOf = ({ pages }: StorySources) =>
  pages.flatMap(({ paragraphs, date }) =>
    paragraphs.map((text) => withYears(text, date))
  )

export const pageDraft = async (
  story: StoryInput,
  sources: StorySources,
  article: PageDraft,
  /** Nobody else is left to ask: what stands of it is kept, and marked. */
  isLast = false
): Promise<NewsDraft | null> => {
  const { catalog, modelName } = article
  const texts = sourcesOf(article, sources)
  const dated = datedOf(sources)
  const righted = (text: string) => rightCast(rightYears(text, dated), dated)
  const {
    headline,
    standfirst,
    body: parts,
    ...rest
  } = timeless(story, article.written)
  const authored = {
    ...rest,
    headline: righted(headline),
    standfirst: righted(standfirst),
    body: parts.map((part) => ({ ...part, text: righted(part.text) })),
  }
  const sentencesIn = ({ standfirst, body }: PageDraft['written']) =>
    piecesOf([standfirst, ...body.map((part) => part.text)])
  const before = await checkBackground(sentencesIn(authored), sources.subject)
  const written = await editArticle(authored, {
    story,
    sources: texts,
    dated,
    ledger: sources.ledger,
    denied: before.denied,
    plannedOf: plannedReader(story, placesOf(sources.pages, catalog)),
  })
  const after = await checkBackground(sentencesIn(written), sources.subject)
  // What the catalog confirms is background the checks of the gate read too.
  const { catalog: held } = story.input
  held.push(
    ...after.confirmed.map((line, at) => ({
      id: `C${held.length + at + 1}`,
      ...line,
    }))
  )
  // What no page bears and the editor left goes, as a denied sentence does.
  const denied = new Map(after.denied)
  const isOfOther = episodeReader(story, placesOf(sources.pages, catalog))
  for (const sentence of [
    ...piecesOf([written.headline]),
    ...sentencesIn(written),
    ...piecesOf(written.body.map(({ subheading }) => subheading ?? '')),
  ]) {
    const isOther = isOfOther(sentence)
    const slip = isOther ? OTHER_EPISODE : slipIn(sentence, dated)
    if (slip) denied.set(sentence, slip)
  }
  const trimmed = trimArticle(story, written, texts, denied)
  if (!trimmed || (trimmed.isPoor && !isLast)) {
    logger.warn('News model draft repeats its source or misdates its event')
    return null
  }
  sources.ledger?.cut(...trimmed.cuts)
  const body = trimmed.article.body.map(({ places, ...part }) => ({
    ...part,
    factIds: places,
  }))
  try {
    const places = placesOf(sources.pages, catalog)
    const draft = toModelDraft(
      story,
      { ...trimmed.article, body },
      (checked) =>
        checkPageArticle(story.input, sources.pages, catalog, checked),
      new Set(places.map(({ id }) => id))
    )
    const paragraphs = sources.pages.flatMap((page) => page.paragraphs)
    const settled = settleFlags(
      { ...draft, modelName },
      {
        paragraphs: body.map(({ factIds }) =>
          citedBy(factIds, sources, catalog)
        ),
        // A bare day has the year of its page.
        pages: datedOf(sources),
        titles: namesOf(story),
      },
      story
    )
    const checkFlags = [
      ...settled,
      ...guessedPronouns({ ...draft, modelName }, paragraphs),
      ...lostSources({ ...draft, modelName }, paragraphs),
      ...trimmed.flags,
    ]
    return { ...draft, checkFlags, modelName }
  } catch (error) {
    logger.warn({ err: error }, 'News model draft does not fit the body')
    return null
  }
}

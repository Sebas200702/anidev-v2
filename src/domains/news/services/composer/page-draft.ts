/**
 * The article of a reading, edited and without what is false, and the draft it
 * makes.
 *
 * @module domains/news/services/composer/page-draft
 */
import { rightCast, rightYears, slipIn } from '@news/utils/fact-slips'
import type { NewsDraft } from '@news/types'
import { episodeReader, OTHER_EPISODE } from '@news/utils/source-claims'
import type { StoryInput } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'
import type { PageDraft, StorySources } from './sources'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { checkBackground } from './background'
import { editArticle } from './editor'
import { builtDraft, datedOf } from './page-build'
import { timeless } from './timeless'
import { trimArticle } from './trim'
import { sourcesOf } from './page-texts'
import { placesOf } from './places'
import { plannedReader } from './planned'

/** An article already edited: it becomes a draft without another request. */
export interface Prepared {
  /** Too much of it went: another author is asked first. */
  isPoor: boolean
  /** @returns `null` when it does not fit the body */
  build: () => NewsDraft | null
}

/** @returns `null` when nothing true is left of it */
export const preparePage = async (
  story: StoryInput,
  sources: StorySources,
  article: PageDraft
): Promise<Prepared | null> => {
  const { catalog } = article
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
  const isOfOther = episodeReader(story, placesOf(sources.pages, catalog))
  const written = await editArticle(authored, {
    story,
    sources: texts,
    dated,
    ledger: sources.ledger,
    denied: before.denied,
    plannedOf: plannedReader(story, placesOf(sources.pages, catalog)),
    isCut: isOfOther,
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
  if (!trimmed || trimmed.isPoor) {
    logger.warn('News model draft repeats its source or misdates its event')
  }
  if (!trimmed) return null
  const build = () => builtDraft(story, sources, article, trimmed)
  return { isPoor: trimmed.isPoor, build }
}

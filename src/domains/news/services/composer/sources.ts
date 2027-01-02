/**
 * The story as a model reads it on its source pages, checked by code, with the
 * article of the same answer. The page text stays in memory until the second
 * reading and goes nowhere else.
 *
 * @module domains/news/services/composer/sources
 */
import type { SourcePage } from '@ai/tools'
import { research } from './research'
import { authorRule } from './rule'
import { lookUp } from './lookups'
import { newLedger } from './ledger'
import { withoutRepeats } from '@news/mappers/source-page'
import { hasArticlePage, readSourcePages } from '@news/services/source-pages'
import {
  buildStoryInput,
  type NewsEvent,
  readCatalog,
  type StoryInput,
  type StoryMaterial,
} from '@news/utils/story-input'
import { mustWait, readPages } from './reader'
import { type ReadStory, unread } from './read-story'
import { noteUnfetched, unfetchedKey } from './tries'

export type { PageDraft, ReadStory, StorySources } from './read-story'

/** Page text enough for an article, headlines apart. */
const FULL_PAGE_CHARS = 500

const isFullPage = (pages: SourcePage[]) =>
  pages.flatMap(({ paragraphs }) => paragraphs.slice(1)).join(' ').length >=
  FULL_PAGE_CHARS

const GRAVE: NewsEvent[] = ['death', 'business']

/**
 * The news is what the outlets agree on in their labels, not the first name of
 * a list, when the reading lost its main claim.
 */
const storyOf = (
  fromPage: StoryInput,
  labelled: StoryInput,
  isMainRead: boolean
): StoryInput => {
  const isGrave = fromPage.events.some((event) => GRAVE.includes(event))
  if (isMainRead || isGrave || !labelled.main.isConfirmed) return fromPage
  const all = (of: (story: StoryInput) => string[]) => [
    ...new Set([...of(labelled), ...of(fromPage)]),
  ]
  return {
    ...labelled,
    deceased: all((story) => story.deceased ?? []),
    conflicts: all((story) => story.conflicts),
  }
}

/** @param mayAsk - Whether these facts may still have their request */
export const readStorySources = async (
  material: StoryMaterial,
  mayAsk: () => Promise<boolean> = async () => true
): Promise<ReadStory> => {
  const labelled = buildStoryInput(material)
  const { signals } = material
  // Labels that hold no claim leave it to the page to tell one.
  const isUnlabelled = !labelled.main.isFound
  // Studio news waits for a person, and costs no model.
  const isBusiness = isUnlabelled && labelled.events[0] === 'business'
  if (isBusiness || !hasArticlePage(signals)) return unread(labelled)
  const urls = signals.flatMap(({ url }) => (url ? [url] : []))
  const isHeldBack =
    (await mustWait(urls)) ||
    (isUnlabelled && (await mustWait(unfetchedKey(urls))))
  if (isHeldBack) return unread(labelled, { isWaiting: true })
  const found = await readSourcePages(signals)
  const { isSuspicious } = found
  const pages = withoutRepeats(found.pages)
  if (pages.length === 0) {
    // With no claim to stand on, one passing failure must not end the story.
    const isWaiting = isUnlabelled && (await noteUnfetched(urls))
    return unread(labelled, { isSuspicious, isWaiting })
  }
  const looked = await lookUp(material, labelled)
  const texts = pages.flatMap((page) => page.paragraphs)
  // Looked up by code: the author has no tool, so the pages are sent once.
  const catalog = [...readCatalog(material).catalog, ...looked.lines]
  const asked = { urls, pages, catalog, labelled, mayAsk }
  const ledger = newLedger()
  const more = () =>
    research({
      title: signals[0]?.title ?? '',
      story: labelled,
      looked,
      lines: catalog,
      pages: texts,
      ledger,
    })
  const rule = authorRule(labelled.events)
  const read = await readPages({ ...asked, rule, more })
  const { answer, isWaiting, isAsked } = read
  const seen = { isSuspicious, isWaiting, isFull: isFullPage(pages) }
  if (!answer) {
    const why = 'No model could read the news on its source page'
    return unread(labelled, { ...seen, isAnswered: isAsked }, why)
  }
  const facts = answer.found
  const fromPage = facts && buildStoryInput(material, facts.facts)
  const isRead = !!fromPage?.main.isFound
  const given = isRead
    ? storyOf(fromPage, labelled, !!facts?.isMainRead)
    : labelled
  const { article: written, provider, model, lines = catalog } = answer
  // Every line the author had is background the checks read too.
  const numbered = lines.map((line, at) => ({ id: `C${at + 1}`, ...line }))
  const built = { ...given, input: { ...given.input, catalog: numbered } }
  const modelName = `${provider}/${model}`
  const article = { written, catalog: lines, modelName }
  const { requests = 1, tokens = 0 } = answer.spent ?? {}
  const { dropped } = answer
  const isLossy = Object.keys(dropped ?? {}).length > 0
  ledger.note('author', {
    requests,
    tokens,
    changed: 0,
    ...(isLossy && { dropped }),
  })
  const sources = {
    pages,
    seen: found.seen,
    article,
    ledger,
    subject: looked.subject,
  }
  if (isRead && facts?.isMainRead) return { ...seen, built, sources }
  // The article is kept for a person: unconfirmed, it never publishes itself.
  // A model did read it: what failed is the check of what it claimed.
  const why = isRead
    ? 'No main claim was verified'
    : 'No claim of the news stands on a quote of its source page'
  const main = { ...built.main, isConfirmed: false, why }
  return {
    ...seen,
    built: { ...built, main },
    sources,
    isAnswered: true,
    isUnaccepted: true,
  }
}

/**
 * The story as a model reads it on its source pages, checked by code, with the
 * article of the same answer. The page text stays in memory until the second
 * reading and goes nowhere else.
 *
 * @module domains/news/services/composer/sources
 */
import type { PageArticle } from '@ai/agents/news-author'
import type { SourcePage } from '@ai/tools'
import type { FactSubject } from '@news/tools/check-facts/types'
import { research } from './research'
import { authorRule } from './rule'
import { lookUp } from './lookups'
import { type Ledger, newLedger } from './ledger'
import { withoutRepeats } from '@news/mappers/source-page'
import { hasArticlePage, readSourcePages } from '@news/services/source-pages'
import {
  buildStoryInput,
  readCatalog,
  type StoryInput,
  type StoryMaterial,
} from '@news/utils/story-input'
import { mustWait, readPages } from './reader'

/** Page text enough for an article, headlines apart. */
const FULL_PAGE_CHARS = 500

/** The article the reading wrote, and the catalog lines it was given. */
export interface PageDraft {
  written: PageArticle
  catalog: { text: string }[]
  /** `provider/model` */
  modelName: string
}

export interface StorySources {
  /** What each step of the newsroom spent. */
  ledger?: Ledger
  /** The entry that is surely the one of the news. */
  subject?: FactSubject
  pages: SourcePage[]
  /** Unless a person has to write from the facts. */
  article?: PageDraft
}

export interface ReadStory {
  built: StoryInput
  /** `null`: no page was read with an answer, so a person decides. */
  sources: StorySources | null
  isSuspicious: boolean
  /** A model failed on its pages and will be asked again later. */
  isWaiting?: boolean
  /** Its pages had their request: no model writes it again. */
  isAnswered?: boolean
  /** Its pages had all the drafts they may have. */
  isSpent?: boolean
  /** The pages hold enough for an article, whatever the labelled facts. */
  isFull?: boolean
}

const unread = (
  built: StoryInput,
  more: Omit<Partial<ReadStory>, 'built' | 'sources'> = {},
  /** Why, when there was a page to read. */
  reason?: string
): ReadStory => ({
  isSuspicious: false,
  ...more,
  built: {
    ...built,
    main: {
      ...built.main,
      isConfirmed: false,
      why: reason || built.main.why || 'No model confirmed it on a source page',
    },
  },
  sources: null,
})

const isFullPage = (pages: SourcePage[]) =>
  pages.flatMap(({ paragraphs }) => paragraphs.slice(1)).join(' ').length >=
  FULL_PAGE_CHARS

/** @param mayAsk - Whether these facts may still have their request */
export const readStorySources = async (
  material: StoryMaterial,
  mayAsk: () => Promise<boolean> = async () => true
): Promise<ReadStory> => {
  const labelled = buildStoryInput(material)
  const { signals } = material
  // Studio news waits for a person, and costs no model.
  if (!labelled.main.isFound || !hasArticlePage(signals)) {
    return unread(labelled)
  }
  const urls = signals.flatMap(({ url }) => (url ? [url] : []))
  if (await mustWait(urls)) return unread(labelled, { isWaiting: true })
  const found = await readSourcePages(signals)
  const { isSuspicious } = found
  const pages = withoutRepeats(found.pages)
  if (pages.length === 0) return unread(labelled, { isSuspicious })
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
    return unread(
      labelled,
      { ...seen, isAnswered: isAsked, isSpent: read.isSpent },
      why
    )
  }
  const facts = answer.found
  const fromPage = facts && buildStoryInput(material, facts.facts)
  const isRead = !!fromPage?.main.isFound
  const given = isRead ? fromPage : labelled
  const { article: written, provider, model, lines = catalog } = answer
  // Every line the author had is background the checks read too.
  const numbered = lines.map((line, at) => ({ id: `C${at + 1}`, ...line }))
  const built = { ...given, input: { ...given.input, catalog: numbered } }
  const modelName = `${provider}/${model}`
  const article = { written, catalog: lines, modelName }
  const { requests = 1, tokens = 0 } = answer.spent ?? {}
  ledger.note('author', { requests, tokens, changed: 0 })
  const sources = { pages, article, ledger, subject: looked.subject }
  if (isRead && facts?.isMainRead) return { ...seen, built, sources }
  // The article is kept for a person: unconfirmed, it never publishes itself.
  // A model did read it: what failed is the check of what it claimed.
  const why = isRead
    ? 'No main claim was verified'
    : 'No claim of the news stands on a quote of its source page'
  const main = { ...built.main, isConfirmed: false, why }
  return { ...seen, built: { ...built, main }, sources, isAnswered: true }
}

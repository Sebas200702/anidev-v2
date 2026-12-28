/**
 * The one request that reads the pages of a story and writes its article. A
 * failure waits before it is tried again; nothing of the answer is kept.
 *
 * @module domains/news/services/composer/reader
 */
import { authorNewsArticle, type PageArticle } from '@ai/agents/news-author'
import type { SourcePage } from '@ai/tools'
import { pageReading } from '@news/cache/page-reading'
import { factsOfReading, type ReadFacts } from '@news/utils/source-claims'
import type { StoryInput } from '@news/utils/story-input'
import { notePageRequest } from './pace'
import { afterFailure, hashOfPages, isSpent, knownOf } from './tries'

export interface Answer {
  /** `null`: it verified no news. */
  found: ReadFacts | null
  article: PageArticle
  provider: string
  model: string
  spent?: { requests: number; tokens: number }
  /** The catalog lines the author was given. */
  lines?: { text: string }[]
}

export interface PagesRead {
  answer: Answer | null
  /** A model failed and will be asked again later. */
  isWaiting: boolean
  /** These facts were asked about already: no model writes them again. */
  isAsked?: boolean
  /** Its answered drafts were all too short: nobody is asked again. */
  isSpent?: boolean
}

export interface Asked {
  urls: string[]
  pages: readonly SourcePage[]
  catalog: readonly { text: string }[]
  labelled: StoryInput
  /** Called right before a first request; a retry needs no leave. */
  mayAsk: () => Promise<boolean>
  /** The rule of this kind of news. */
  rule?: string
  /** Catalog lines that cost a request: asked only when the pages are. */
  more?: () => Promise<{ text: string }[]>
}

/** Asked before any page is opened: a story that waits costs nothing. */
export const mustWait = async (urls: string[]): Promise<boolean> => {
  const known = await pageReading.get(urls)
  return known !== null && known.until > Date.now()
}

export const readPages = async ({
  urls,
  pages,
  catalog,
  labelled,
  mayAsk,
  rule,
  more,
}: Asked): Promise<PagesRead> => {
  const hash = hashOfPages(pages)
  const known = knownOf(hash, await pageReading.get(urls))
  const none = { answer: null, isWaiting: false }
  if (isSpent(known)) return { ...none, isSpent: true }
  if (known.until > Date.now()) return { ...none, isWaiting: true }
  const { tried = [], unread, short, unanswered } = known
  const isFirst =
    !known.failures &&
    !known.quotaSince &&
    !tried.length &&
    !(unread || short || unanswered)
  if (isFirst && !(await mayAsk())) {
    return { ...none, isAsked: true }
  }
  notePageRequest()
  const added = (await more?.()) ?? []
  const lines = [...catalog, ...added]
  const result = await authorNewsArticle(pages, lines, {
    rule,
    ...(tried.length && { exclude: tried }),
  })
  if (!result.ok) {
    const next = afterFailure(known, result.error?.reason)
    await pageReading.set(urls, next)
    return { ...none, isWaiting: next.until > 0 }
  }
  // Failures stay: a draft too short to keep adds to them.
  await pageReading.set(urls, {
    hash,
    failures: known.failures,
    until: 0,
    ...(tried.length && { tried }),
    ...(unread && { unread }),
    ...(short && { short }),
  })
  const { article, ...reading } = result.output
  const found = factsOfReading(reading, pages, labelled)
  const { provider, model } = result
  const { requests, usage } = result
  const spent = {
    requests,
    tokens: (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0),
  }
  const answer = { found, article, provider, model, spent, lines }
  return { answer, isWaiting: false }
}

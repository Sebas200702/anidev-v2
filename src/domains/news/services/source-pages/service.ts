/**
 * The pages a story's sources link to, as clean numbered paragraphs. They live
 * in memory for one draft: never stored, cached or logged.
 *
 * @module domains/news/services/source-pages/service
 */
import type { SourcePage } from '@ai/tools'
import { toSourcePage } from '@news/mappers/source-page'
import type { StorySignal } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'
import { outletOf } from './outlets'
import { createPageReader } from './request'

/** Two outlets are enough to read one story within its budget. */
const MAX_PAGES = 2

const reader = createPageReader()

/** The scraper's switch: it leaves every outlet on its feed. */
// eslint-disable-next-line node/no-process-env -- shared with the scraper, optional
const isOn = () => process.env.NEWS_PAGES?.toLowerCase() !== 'off'

export interface SourcePages {
  pages: SourcePage[]
  /** Some paragraph gave orders to a model and was left out. */
  isSuspicious: boolean
}

const readable = (signals: StorySignal[]) => {
  const seen = new Set<string>()
  return signals.flatMap((signal) => {
    const outlet = signal.url ? outletOf(signal.url) : null
    if (!signal.url || !outlet || seen.has(outlet.host)) return []
    seen.add(outlet.host)
    return [{ signal, url: signal.url, outlet }]
  })
}

/** @returns No pages when none may or could be read; never throws. */
export const readSourcePages = async (
  signals: StorySignal[],
  read = reader
): Promise<SourcePages> => {
  if (!isOn()) return { pages: [], isSuspicious: false }
  const wanted = readable(signals).slice(0, MAX_PAGES)
  const results = await Promise.all(
    wanted.map(async ({ signal, url, outlet }) => {
      try {
        return toSourcePage(await read(url, outlet), {
          bodyClass: outlet.body,
          title: signal.title,
          outlet: outlet.host,
          sourceName: signal.sourceName,
          date: signal.publishedAt?.toISOString().slice(0, 10) ?? '',
          budget: wanted.length,
        })
      } catch (error) {
        // The reason only: a message of ours, or the kind of failure.
        logger.warn({ outlet: outlet.host, reason: (error as Error).name })
        return null
      }
    })
  )
  const found = results.filter((page) => page !== null)
  return {
    pages: found
      .filter(({ paragraphs }) => paragraphs.length > 1)
      .map(({ isSuspicious: _, ...page }, index) => ({
        ...page,
        number: index + 1,
      })),
    isSuspicious: found.some((page) => page.isSuspicious),
  }
}

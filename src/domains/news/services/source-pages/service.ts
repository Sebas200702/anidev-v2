/**
 * The pages a story's sources link to, as clean numbered paragraphs. They live
 * in memory for one draft: never stored, cached or logged.
 *
 * @module domains/news/services/source-pages/service
 */
import type { SourcePage } from '@ai/tools'
import { toSourcePage } from '@news/mappers/source-page'
import { pageHash, type SeenPage } from '@news/utils/evidence'
import type { StorySignal } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'
import { isOn, readable } from './readable'
import { pageReader } from './reader'

export interface SourcePages {
  pages: SourcePage[]
  /** Some paragraph gave orders to a model and was left out. */
  isSuspicious: boolean
  /** Each page by address, time and hash of its text. */
  seen?: SeenPage[]
}

/** @returns No pages when none may or could be read; never throws. */
export const readSourcePages = async (
  signals: StorySignal[],
  read = pageReader
): Promise<SourcePages> => {
  if (!isOn()) return { pages: [], isSuspicious: false }
  const wanted = readable(signals)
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
  const told = results.flatMap((page, at) =>
    page && page.paragraphs.length > 1 ? [{ page, url: wanted[at].url }] : []
  )
  const readAt = new Date().toISOString()
  return {
    pages: told.map(({ page: { isSuspicious: _, ...page } }, index) => ({
      ...page,
      number: index + 1,
    })),
    ...(told.length > 0 && {
      seen: told.map(({ page: { paragraphs }, url }, index) => ({
        number: index + 1,
        url,
        readAt,
        hash: pageHash(paragraphs),
        paragraphs,
      })),
    }),
    isSuspicious: found.some((page) => page.isSuspicious),
  }
}

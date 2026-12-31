/**
 * How often the pages of a story were tried, and when again. Counts only.
 *
 * @module domains/news/services/composer/tries
 */
import { createHash } from 'node:crypto'
import type { SourcePage } from '@ai/tools'
import { type PageReading, pageReading } from '@news/cache/page-reading'

const HOUR_MS = 3_600_000
/** A spent quota is no fault of the pages, but for so long only. */
const QUOTA_DAYS_MS = 3 * 24 * HOUR_MS
/** After the first failure and the second; the third one is the last. */
const WAITS_MS = [HOUR_MS, 6 * HOUR_MS]
const MAX_FAILURES = WAITS_MS.length + 1

/** Asked as often as they may be. */
export const isSpent = ({ failures }: PageReading) => failures >= MAX_FAILURES

/** What is kept of a reading, to tell whether the pages are still those. */
export const hashOfPages = (pages: readonly SourcePage[]) =>
  createHash('sha256').update(JSON.stringify(pages)).digest('hex')

const failed = (known: PageReading): PageReading => {
  const { failures } = known
  const wait = WAITS_MS[failures]
  return {
    ...known,
    failures: failures + 1,
    until: wait ? Date.now() + wait : 0,
  }
}

/**
 * A draft too short to store counts as a failed reading of its pages.
 *
 * @returns Whether they will be read again
 */
export const noteShort = async (
  urls: string[],
  pages: readonly SourcePage[]
): Promise<boolean> => {
  const known = knownOf(hashOfPages(pages), await pageReading.get(urls))
  const next = failed(known)
  await pageReading.set(urls, next)
  return next.until > 0
}

/**
 * Apart from the failures of the model: a page that was never read must not
 * count as a request made about the story.
 */
export const unfetchedKey = (urls: string[]) => [...urls, '#unfetched']

/** @returns Whether pages that could not be fetched will be tried again */
export const noteUnfetched = async (urls: string[]): Promise<boolean> => {
  const key = unfetchedKey(urls)
  const known = await pageReading.get(key)
  const next = failed(known ?? { hash: '', failures: 0, until: 0 })
  await pageReading.set(key, next)
  return next.until > 0
}

/** `reason` is that of the failed run. */
export const afterFailure = (
  known: PageReading,
  reason?: string
): PageReading => {
  if (reason !== 'exhausted' && reason !== 'unavailable') {
    return failed(known)
  }
  const quotaSince = known.quotaSince ?? Date.now()
  if (Date.now() - quotaSince >= QUOTA_DAYS_MS) {
    return failed({ ...known, quotaSince })
  }
  return { ...known, quotaSince, until: Date.now() + HOUR_MS }
}

/** Another text starts again; a wait for quota goes on. */
export const knownOf = (
  hash: string,
  stored: PageReading | null
): PageReading => {
  if (stored?.hash === hash) return stored
  const { quotaSince } = stored ?? {}
  return { hash, failures: 0, until: 0, ...(quotaSince && { quotaSince }) }
}

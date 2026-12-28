/**
 * How often the pages of a story were tried, and when again. Counts only.
 * While nobody reviews, only an answered draft spends a try: an outage of ours
 * waits until the news is too old (`isTooOld`).
 *
 * @module domains/news/services/composer/tries
 */
import { createHash } from 'node:crypto'
import type { SourcePage } from '@ai/tools'
import { env } from '@config/env'
import { type PageReading, pageReading } from '@news/cache/page-reading'

const HOUR_MS = 3_600_000
/** A spent quota is no fault of the pages, but for so long only. */
const QUOTA_DAYS_MS = 3 * 24 * HOUR_MS
/** After the first failure and the second; the third one is the last. */
const WAITS_MS = [HOUR_MS, 6 * HOUR_MS]
/** Readers without an answer: past the next reset of every free quota. */
const UNREAD_WAIT_MS = 12 * HOUR_MS
const MAX_UNREAD = 4
const MAX_FAILURES = WAITS_MS.length + 1

const isPatient = () => env.NEWS_AUTO_PUBLISH === 'true'

/** Asked as often as they may be. */
export const isSpent = ({ failures, short = 0 }: PageReading) =>
  (isPatient() ? short : failures) >= MAX_FAILURES

/** @returns The same tries, to be asked again after the usual wait */
const unanswered = (known: PageReading): PageReading => {
  const { unanswered: before = 0 } = known
  const wait = WAITS_MS[before] ?? WAITS_MS[WAITS_MS.length - 1]
  return { ...known, unanswered: before + 1, until: Date.now() + wait }
}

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
  const { short = 0 } = known
  const next = failed(isPatient() ? { ...known, failures: short } : known)
  await pageReading.set(
    urls,
    isPatient()
      ? { ...next, failures: known.failures, short: next.failures }
      : next
  )
  return next.until > 0
}

/**
 * An automatic article that may not publish: once more when the text failed,
 * by another author; when it could not be read, for as long as it is news.
 *
 * @returns Whether it is tried again
 */
export const noteFailed = async (
  urls: string[],
  pages: readonly SourcePage[],
  { model }: { model?: string }
): Promise<boolean> => {
  const stored = await pageReading.get(urls)
  // Without its pages, what is known of them stays.
  const isSame = stored && !pages.length
  const known = isSame ? stored : knownOf(hashOfPages(pages), stored)
  const { tried = [], unread = 0 } = known
  const isOut = !isPatient() && unread >= MAX_UNREAD
  if (model ? tried.length > 0 : isOut) return false
  const wait = model ? WAITS_MS[0] : UNREAD_WAIT_MS
  await pageReading.set(urls, {
    ...known,
    until: Date.now() + wait,
    ...(model
      ? { tried: [model.slice(model.indexOf('/') + 1)] }
      : { unread: unread + 1 }),
  })
  return true
}

/** `reason` is that of the failed run. */
export const afterFailure = (
  known: PageReading,
  reason?: string
): PageReading => {
  if (reason !== 'exhausted' && reason !== 'unavailable') {
    return isPatient() ? unanswered(known) : failed(known)
  }
  const quotaSince = known.quotaSince ?? Date.now()
  if (!isPatient() && Date.now() - quotaSince >= QUOTA_DAYS_MS) {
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

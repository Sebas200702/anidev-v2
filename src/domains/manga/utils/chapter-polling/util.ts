/**
 * Polls the chapters endpoint with backoff until chapters arrive.
 *
 * @module domains/manga/utils/chapter-polling/util
 * @remarks
 * Shared by the chapter list and the player's manga source. `pending` means
 * the server is still looking for chapters: keep asking, each time a little
 * later, until some arrive or the deadline passes. A settled answer with no
 * chapters is final (the server already tried); a failed request counts as
 * pending, so a flaky network never shows an empty state early. It settles
 * as soon as chapters of the wanted language exist, even if the server still
 * looks for more.
 */
import {
  POLL_BASE_MS,
  POLL_DEADLINE_MS,
  POLL_GROWTH,
  POLL_MAX_MS,
} from './constants'
import type { PollOptions, PollResult, PollableState } from './types'

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms))

/** Wait before the ask that follows attempt number `attempt` (zero-based). */
export const nextPollDelay = (attempt: number): number =>
  Math.min(POLL_MAX_MS, Math.round(POLL_BASE_MS * POLL_GROWTH ** attempt))

const hasWanted = (state: PollableState, language?: string): boolean =>
  language === undefined
    ? state.chapters.length > 0
    : state.chapters.some((chapter) => chapter.language === language)

/** Asks until chapters of the wanted language exist, it settles, or time is up. */
export const pollChapters = async <T extends PollableState>(
  options: PollOptions<T>
): Promise<PollResult<T>> => {
  const now = options.now ?? Date.now
  const sleep = options.sleep ?? defaultSleep
  const deadline = now() + (options.deadlineMs ?? POLL_DEADLINE_MS)
  let last: T | null = null
  for (let attempt = 0; ; attempt += 1) {
    if (options.signal?.aborted) return { outcome: 'aborted', state: last }
    const state = await options.fetchState()
    if (state) {
      last = state
      options.onState?.(state)
      const isReady = hasWanted(state, options.language)
      if (isReady) return { outcome: 'ready', state }
      if (!state.pending) return { outcome: 'empty', state }
    }
    if (now() >= deadline) return { outcome: 'empty', state: last }
    await sleep(nextPollDelay(attempt))
  }
}

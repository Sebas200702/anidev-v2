/**
 * Types of the chapter polling logic.
 *
 * @module domains/manga/utils/chapter-polling/types
 */

/** The part of a chapters answer the poller reads. */
export interface PollableState {
  chapters: { language: string }[]
  languages: { language: string; count: number }[]
  pending: boolean
}

/** How a poll ended. */
export type PollOutcome = 'ready' | 'empty' | 'aborted'

/** Collaborators and options of `pollChapters`. */
export interface PollOptions<T extends PollableState = PollableState> {
  /** One ask; `null` when the request failed. */
  fetchState: () => Promise<T | null>
  /** Wanted language; chapters of another one do not count as ready. */
  language?: string
  /** Called with every answer, so the UI can update while polling. */
  onState?: (state: T) => void
  now?: () => number
  sleep?: (ms: number) => Promise<void>
  deadlineMs?: number
  signal?: AbortSignal
}

/** Final answer of a poll. */
export interface PollResult<T extends PollableState = PollableState> {
  outcome: PollOutcome
  state: T | null
}

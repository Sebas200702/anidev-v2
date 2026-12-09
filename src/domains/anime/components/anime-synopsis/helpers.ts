/**
 * Pure helpers for the detail-page synopsis.
 *
 * @module domains/anime/components/anime-synopsis/helpers
 */
import { SYNOPSIS_CLAMP_THRESHOLD } from './constants'

/**
 * MAL closes synopses with a bracketed source credit, e.g. `[Written by …]`.
 * Scanned by index: the equivalent regex backtracks super-linearly.
 */
const findTrailingCredit = (text: string) => {
  const close = text.length - 1
  if (text[close] !== ']') return undefined
  const open = text.indexOf('[', text.lastIndexOf(']', close - 1) + 1)
  if (open < 0 || open === close - 1) return undefined
  return { start: open, credit: text.slice(open + 1, close).trim() }
}

/** The synopsis split for display. */
export interface SynopsisParts {
  body: string
  /** Source credit without brackets, rendered apart from the prose */
  credit?: string
  /** Whether the body is long enough to clamp behind "Read more" */
  isLong: boolean
}

/**
 * Splits MAL's trailing source credit off the synopsis.
 *
 * @param synopsis - Raw synopsis from the full DTO
 * @returns The trimmed body, its credit and whether it needs clamping
 */
export const splitSynopsis = (synopsis: string): SynopsisParts => {
  const trimmed = synopsis.trimEnd()
  const found = findTrailingCredit(trimmed)
  const body = (found ? trimmed.slice(0, found.start) : trimmed).trim()
  return {
    body,
    credit: found?.credit,
    isLong: body.length > SYNOPSIS_CLAMP_THRESHOLD,
  }
}

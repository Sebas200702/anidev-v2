/**
 * Pure helpers for the detail-page synopsis.
 *
 * @module domains/anime/components/anime-synopsis/helpers
 */
import { SYNOPSIS_CLAMP_THRESHOLD } from './constants'

/** MAL closes synopses with a bracketed source credit, e.g. `[Written by …]`. */
const TRAILING_CREDIT = /\s*\[([^\]]+)\]\s*$/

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
  const match = synopsis.match(TRAILING_CREDIT)
  const body = (match ? synopsis.slice(0, match.index) : synopsis).trim()
  return {
    body,
    credit: match?.[1].trim(),
    isLong: body.length > SYNOPSIS_CLAMP_THRESHOLD,
  }
}

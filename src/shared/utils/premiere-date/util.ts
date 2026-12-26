/**
 * Whether the day and month of a premiere are confirmed.
 *
 * @module shared/utils/premiere-date/util
 * @remarks
 * When MyAnimeList only knows the month or the year, `aired_from` is stored
 * as day 1 and there is no precision column, so it is inferred here.
 */
import type { PremiereInput, PremierePrecision } from './types'

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')

/**
 * @returns `null` without a date. Only an unaired title on day 1 with no
 * broadcast day is unconfirmed; in January a year-only date looks the same,
 * so only the year counts.
 * @example
 * premierePrecision({ airedFrom: '2027-01-01', status: 'Not yet aired',
 *   broadcastDay: null }) // 'year'
 */
export const premierePrecision = ({
  airedFrom,
  status,
  broadcastDay,
}: PremiereInput): PremierePrecision | null => {
  if (!airedFrom) return null
  const isPlaceholder =
    status === 'Not yet aired' &&
    !broadcastDay &&
    airedFrom.slice(8, 10) === '01'
  if (!isPlaceholder) return 'day'
  return airedFrom.slice(5, 7) === '01' ? 'year' : 'month'
}

/**
 * @returns `2027 (date TBA)` or `Oct 2026 (day TBA)`; `undefined` when the
 * date is confirmed or absent, so the caller formats it as usual
 */
export const unconfirmedPremiereLabel = (
  airedFrom: string | null | undefined,
  precision: PremierePrecision | null
): string | undefined => {
  if (!airedFrom) return undefined
  const year = airedFrom.slice(0, 4)
  if (precision === 'year') return `${year} (date TBA)`
  if (precision !== 'month') return undefined
  return `${MONTHS[Number(airedFrom.slice(5, 7)) - 1]} ${year} (day TBA)`
}

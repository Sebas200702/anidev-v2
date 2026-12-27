/**
 * Dates of which only a part may be known.
 *
 * @module domains/people/utils/partial-date/util
 * @remarks
 * Stored formats: `YYYY-MM-DD`, `YYYY-MM`, `YYYY` and `--MM-DD` (a day
 * without a year).
 */
const PARTIAL_DATE = /^(?:(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?|--(\d{2})-(\d{2}))$/
/** Leap year, so that a yearless February 29 stays valid. */
const ANY_LEAP_YEAR = '2000'

/**
 * @param value - Stored partial date
 * @param month - `long` (`December`) or `short` (`Dec`)
 * @returns The known parts in English, or `''` for anything else
 *
 * @example
 * ```ts
 * formatPartialDate('--12-25') // 'December 25'
 * ```
 */
export const formatPartialDate = (
  value: string | null | undefined,
  month: 'long' | 'short' = 'long'
): string => {
  const match = PARTIAL_DATE.exec(value?.trim() ?? '')
  if (!match) return ''
  const [, year, ofYear, day, yearlessMonth, yearlessDay] = match
  if (year && !ofYear) return year
  const iso = `${year ?? ANY_LEAP_YEAR}-${ofYear ?? yearlessMonth}-${day ?? yearlessDay ?? '01'}`
  const date = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || !date.toISOString().startsWith(iso)) {
    return ''
  }
  return date.toLocaleDateString('en-US', {
    year: year ? 'numeric' : undefined,
    month,
    day: day || yearlessDay ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
}

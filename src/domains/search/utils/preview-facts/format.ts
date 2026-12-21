/**
 * Text formatters of the quick-search preview panel.
 *
 * @module domains/search/utils/preview-facts/format
 * @remarks Pure functions: no DOM, so they are unit-tested in Node.
 */
import {
  QUICK_SEARCH_PREVIEW_ISO_DATE,
  QUICK_SEARCH_PREVIEW_MONTHS,
} from './constants'
import type { QuickSearchRow } from '@search/utils/search-rows'

const parseIso = (value?: string | null) => {
  const match = value ? QUICK_SEARCH_PREVIEW_ISO_DATE.exec(value) : null
  if (!match) return undefined
  const [, year, month, day] = match
  return { year: Number(year), month: Number(month), day: Number(day) }
}

/** `2023-09-29` → `Sep ’23`. */
export const formatMonthYear = (value?: string | null) => {
  const date = parseIso(value)
  if (!date) return undefined
  const month = QUICK_SEARCH_PREVIEW_MONTHS[date.month - 1]
  return `${month} ’${String(date.year).slice(-2)}`
}

/** `Sep ’23 → Mar ’24`; a missing end reads `Sep ’23 →` (still running). */
export const formatRange = (from?: string | null, to?: string | null) => {
  const start = formatMonthYear(from)
  if (!start) return undefined
  const end = formatMonthYear(to)
  return end && end !== start ? `${start} → ${end}` : `${start} →`
}

/** Like {@link formatRange} for a finished run: a missing end reads `Sep ’20`. */
export const formatSpan = (from?: string | null, to?: string | null) => {
  const range = formatRange(from, to)
  return range?.endsWith(' →') ? range.slice(0, -2) : range
}

/** `1990-09-27` → `Sep 27, 1990`; free text is returned as is. */
export const formatFullDate = (value?: string | null) => {
  const date = parseIso(value)
  if (!date) return value || undefined
  const month = QUICK_SEARCH_PREVIEW_MONTHS[date.month - 1]
  return `${month} ${date.day}, ${date.year}`
}

/** Whole years between an ISO birthday and `now`. */
export const getAge = (value?: string | null, now = new Date()) => {
  const date = parseIso(value)
  if (!date) return undefined
  const hadBirthday =
    now.getMonth() + 1 > date.month ||
    (now.getMonth() + 1 === date.month && now.getDate() >= date.day)
  return now.getFullYear() - date.year - (hadBirthday ? 0 : 1)
}

/** `951697` → `952K`, `7848` → `7.8K`. */
export const formatCompact = (value?: number | null) =>
  typeof value === 'number' && value > 0
    ? new Intl.NumberFormat('en-US', {
        notation: 'compact',
        maximumFractionDigits: value < 1e4 || value >= 1e6 ? 1 : 0,
      }).format(value)
    : undefined

/** MAL "Family, Given" → "Given Family". */
export const flipName = (name: string) => {
  const [family, given] = name.split(', ')
  return given ? `${given} ${family}` : name
}

/** MAL "Yamada, Kanehito" → "K. Yamada". */
export const shortName = (name: string) => {
  const [family, given] = name.split(', ')
  return given ? `${given.charAt(0)}. ${family}` : name
}

/** `VOICE ACTOR` → `Voice actor`. */
export const toSentenceCase = (value?: string) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase() : undefined

/** `25 min per ep` → `25 min`. */
export const formatDuration = (value?: string | null) =>
  value?.replace(/per ep\.?$/i, '').trimEnd() || undefined

/** The " · " separated facts of the row. */
export const getMetaParts = (row: QuickSearchRow) =>
  row.meta.split(' · ').filter(Boolean)

/** First meta fact matching `pattern`, as its first capture group. */
export const findMeta = (row: QuickSearchRow, pattern: RegExp) => {
  for (const part of getMetaParts(row)) {
    const match = pattern.exec(part)
    if (match) return match[1] ?? match[0]
  }
  return undefined
}

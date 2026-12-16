/**
 * Pure helpers of the studio and magazine pages.
 *
 * @module domains/producer/mappers/producer-page/helpers
 */
import type { EntityBar } from '@components/entity-page'
import { normalizeStatus } from '@utils/status'
import type { ProducerNameRow } from '@producer/repositories/producer-names'
import { MAGAZINE_STATUS_ORDER } from '@producer/constants'
import type {
  ProducerNames,
  StatusCount,
  StatusSegment,
  YearCount,
} from './types'

/**
 * Splits a producer's titles into company and magazine names.
 *
 * @param rows - Titles with their magazine flag, `Default` first
 * @returns Both name lists and whether the id is shared by the two entities
 *
 * @remarks
 * A producer with no magazine-flagged title has no ambiguity: every title is
 * both a candidate company and magazine name (a manga-only publisher).
 */
export const resolveProducerNames = (
  rows: ProducerNameRow[]
): ProducerNames => {
  const hasMagazine = rows.some(({ isMagazine }) => isMagazine)
  const company = rows.filter(({ isMagazine }) => !isMagazine)
  const magazine = rows.filter(({ isMagazine }) => isMagazine || !hasMagazine)
  return {
    company: company.map(({ title }) => title),
    magazine: magazine.map(({ title }) => title),
    isAmbiguous: hasMagazine && company.length > 0,
  }
}

const UNKNOWN_FOUNDING = /^unknown$/i
const MONTH_COMMA_YEAR = /^([A-Za-z]{3,9}),\s*(\d{4})$/

/**
 * Founding date as MAL stores it, tidied for display.
 *
 * @param raw - `producer.established` (`Jul 12, 1985`, `Nov, 1997`, `Unknown`)
 * @returns The date (`Nov 1997` for a month and year), or `null` when unknown
 */
export const formatEstablished = (raw: string | null): string | null => {
  const text = raw?.trim()
  if (!text || UNKNOWN_FOUNDING.test(text)) return null
  return text.replace(MONTH_COMMA_YEAR, '$1 $2')
}

/**
 * Years as chart columns: every year from the first to the last, zero where
 * nothing was released.
 *
 * @param perYear - Counts for the years that have releases
 * @returns One bar per year in order; `[]` without data
 */
export const fillYearBars = (perYear: YearCount[]): EntityBar[] => {
  const counts = new Map(perYear.map(({ year, count }) => [year, count]))
  const years = [...counts.keys()]
  if (years.length === 0) return []
  const first = Math.min(...years)
  const last = Math.max(...years)
  return Array.from({ length: last - first + 1 }, (_, index) => ({
    label: String(first + index),
    value: counts.get(first + index) ?? 0,
  }))
}

/**
 * Active years as `1991 – 2027`, or a single year.
 *
 * @returns The range, or `null` when no year is known
 */
export const formatYearRange = (
  first: number | null,
  last: number | null
): string | null => {
  if (!first || !last) return null
  return first === last ? String(first) : `${first} – ${last}`
}

/**
 * Publication status counts grouped into the four states the bar draws.
 *
 * @param counts - Series per raw status
 * @returns Segments in display order, with zero counts kept
 */
export const buildStatusSegments = (counts: StatusCount[]): StatusSegment[] => {
  const totals = new Map<string, number>()
  for (const { status, series } of counts) {
    const key = normalizeStatus(status)
    if (key) totals.set(key, (totals.get(key) ?? 0) + series)
  }
  return MAGAZINE_STATUS_ORDER.map(({ key, label }) => ({
    key,
    label,
    count: totals.get(key) ?? 0,
  }))
}

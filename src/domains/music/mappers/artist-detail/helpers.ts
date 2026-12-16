/**
 * Pure helpers of the artist detail mapper.
 *
 * @module domains/music/mappers/artist-detail/helpers
 */
import type {
  ArtistInfoRow,
  ArtistLink,
  ArtistYearBar,
  ArtistYearRow,
} from '@music/types'
import {
  ABOUT_FACT_LINE,
  ABOUT_INFO_FACTS,
  ABOUT_LINK_NETWORKS,
  MONTH_NAMES,
  SOCIAL_HANDLE,
} from './constants'

/** `key → value` of the first occurrence of every `Key: value` line. */
const readFactLines = (about: string): Map<string, string> => {
  const facts = new Map<string, string>()
  for (const line of about.split(/\r?\n/)) {
    const [, key, value] = ABOUT_FACT_LINE.exec(line.trim()) ?? []
    if (!key || !value) continue
    const name = key.trim().toLowerCase()
    if (!facts.has(name)) facts.set(name, value.trim())
  }
  return facts
}

const findFact = (facts: Map<string, string>, aliases: readonly string[]) =>
  aliases.map((alias) => facts.get(alias)).find(Boolean)

/**
 * Reads the profile facts and the social links out of a staff biography.
 *
 * @param about - MAL biography (`Hometown: Tokyo` lines, free text, then
 * `X: @handle` lines); `null` when the staff row has none
 * @returns Known facts in display order and the networks with a valid handle;
 * whatever the text does not state is left out
 *
 * @example
 * ```ts
 * parseArtistAbout('Height: 153 cm\nX: @NM_NANAPARTY')
 * // { info: [{ label: 'Height', value: '153 cm' }],
 * //   links: [{ label: 'X', handle: '@NM_NANAPARTY', href: 'https://x.com/NM_NANAPARTY' }] }
 * ```
 */
export const parseArtistAbout = (
  about: string | null
): { info: ArtistInfoRow[]; links: ArtistLink[] } => {
  if (!about) return { info: [], links: [] }
  const facts = readFactLines(about)
  const info = ABOUT_INFO_FACTS.flatMap(({ label, aliases }) => {
    const value = findFact(facts, aliases)
    return value ? [{ label, value }] : []
  })
  const links = ABOUT_LINK_NETWORKS.flatMap(
    ({ label, aliases, profileUrl }) => {
      const handle = findFact(facts, aliases)
      if (!handle || !SOCIAL_HANDLE.test(handle)) return []
      return [
        { label, handle, href: `${profileUrl}${handle.replace('@', '')}` },
      ]
    }
  )
  return { info, links }
}

/**
 * Formats a stored birth date.
 *
 * @param birthday - `YYYY-MM-DD` as imported from MAL
 * @returns `Jan 21, 1980`, or `undefined` for a missing or partial date
 */
export const formatBirthday = (birthday: string | null): string | undefined => {
  const [, year, month, day] = birthday?.match(/^(\d{4})-(\d{2})-(\d{2})/) ?? []
  const monthName = MONTH_NAMES[Number(month) - 1]
  if (!monthName || !Number(day)) return undefined
  return `${monthName} ${Number(day)}, ${year}`
}

/**
 * Turns the per-year counts into chart columns.
 *
 * @param rows - One row per release year, `null` year = undated
 * @returns Columns from the first to the last dated year (years without a
 * theme are `0`) and the number of undated themes
 */
export const buildYearBars = (
  rows: ArtistYearRow[]
): { years: ArtistYearBar[]; undatedThemes: number } => {
  const byYear = new Map<number, number>()
  let undatedThemes = 0
  for (const { year, themes } of rows) {
    if (year === null) undatedThemes += themes
    else byYear.set(year, (byYear.get(year) ?? 0) + themes)
  }
  if (byYear.size === 0) return { years: [], undatedThemes }
  const dated = [...byYear.keys()]
  const first = Math.min(...dated)
  const last = Math.max(...dated)
  const years = Array.from({ length: last - first + 1 }, (_, index) => ({
    year: first + index,
    themes: byYear.get(first + index) ?? 0,
  }))
  return { years, undatedThemes }
}

/**
 * Free-text biography of a staff `about`: every line that is not a
 * `Key: value` fact (birth name, social handles…), joined with spaces.
 *
 * @returns The text, or `null` when the about only holds facts
 * @example
 * extractArtistBio('X: @duo\n\nA duo.') // 'A duo.'
 */
export const extractArtistBio = (about: string | null): string | null => {
  if (!about) return null
  const text = about
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !ABOUT_FACT_LINE.test(line))
    .join(' ')
  return text || null
}

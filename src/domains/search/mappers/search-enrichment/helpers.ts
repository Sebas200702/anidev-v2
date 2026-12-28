/**
 * Pure value helpers of the catalog search enrichment.
 *
 * @module domains/search/mappers/search-enrichment/helpers
 */
import {
  SEARCH_CARD_CAST_ROLES,
  SEARCH_CARD_ISO_DATE_PATTERN,
  type SEARCH_STAFF_KINDS,
} from '@search/constants'

type CastRoleLabel = (typeof SEARCH_CARD_CAST_ROLES)[number]
type StaffKind = (typeof SEARCH_STAFF_KINDS)[number]

/**
 * Maps the lowest cast-role rank of a character (`0` main, `1` supporting,
 * `2` anything else) to its label; `null` without a non-adult appearance.
 */
export const toCastRoleLabel = (rank: number | null): CastRoleLabel | null =>
  rank == null
    ? null
    : (SEARCH_CARD_CAST_ROLES[rank] ?? SEARCH_CARD_CAST_ROLES[2])

/**
 * Keeps a birthday only when it is a real calendar date (`YYYY-MM-DD`);
 * partial values such as `1981` or `1989-11` become `null`.
 */
export const toIsoBirthday = (raw: string | null): string | null => {
  const match = raw ? SEARCH_CARD_ISO_DATE_PATTERN.exec(raw) : null
  if (!match) return null
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? raw
    : null
}

/**
 * `voice-actor` when the person voices at least as many characters as they
 * hold anime staff credits (and voices at least one), else `staff`.
 */
export const toStaffKind = (voiceRoles: number, credits: number): StaffKind =>
  voiceRoles > 0 && voiceRoles >= credits ? 'voice-actor' : 'staff'

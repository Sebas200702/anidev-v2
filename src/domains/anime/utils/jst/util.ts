/**
 * Broadcast day names of the Japanese schedule.
 *
 * @module domains/anime/utils/jst/util
 */
const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const

/**
 * @param value - Stored broadcast day (`Fridays`, `Monday`, `Unknown`)
 * @returns The weekday number, or `null` when it names no day
 */
export const toWeekday = (value: string | null | undefined): number | null => {
  const name = value?.trim().toLowerCase().replace(/s$/, '')
  const day = WEEKDAYS.findIndex((weekday) => weekday === name)
  return day === -1 ? null : day
}

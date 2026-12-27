/**
 * Links of `/calendar`: every view, week, day and filter is a URL.
 *
 * @module domains/anime/utils/calendar-url/util
 */

export type CalendarParams = Record<string, string | number | null | undefined>

export const CALENDAR_PATH = '/calendar'

/**
 * @returns `/calendar` with the params that have a value; `kind=anime` is the
 * default and is left out
 */
export const calendarHref = (params: CalendarParams = {}): string => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') continue
    if (key === 'kind' && value === 'anime') continue
    query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `${CALENDAR_PATH}?${text}` : CALENDAR_PATH
}

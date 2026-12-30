/**
 * Rewrites the landing calendar in the visitor's time zone.
 *
 * @module domains/search/components/welcome/calendar-zone
 * @remarks The cached HTML is in Japan time and says so; the local zone is
 * only claimed once the hours have been converted.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  formatClock,
  weekdayName,
  zonedParts,
} from '@anime/utils/calendar-time'

/**
 * @param root - The calendar section
 * @param zone - The visitor's IANA time zone
 */
export const showWelcomeZone = (root: HTMLElement, zone: string): void => {
  for (const time of root.querySelectorAll<HTMLElement>('[data-at]')) {
    const { date, minutes } = zonedParts(Number(time.dataset.at), zone)
    // The columns are Japan dates: name the day when the visitor's differs.
    const day =
      date === time.dataset.date
        ? ''
        : `${clientText(weekdayName(date).slice(0, 3))} `
    time.textContent = `${day}${formatClock(minutes)}`
  }
  const line = root.querySelector('[data-week-zone]')
  if (line) {
    line.textContent = clientText(
      'The whole week, with airing times in your time zone.'
    )
  }
}

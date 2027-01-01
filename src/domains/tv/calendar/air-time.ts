/**
 * When an episode airs, in a few letters: `Fri 14:30`.
 *
 * @module domains/tv/calendar/air-time
 * @remarks
 * The server writes it with the hour of Japan (`data-tv-air` keeps the
 * instant) and the browser writes it again with the hour of the viewer.
 */
import { JST_ZONE } from '@anime/utils/calendar-time'
import { pageLocale } from '@shared/i18n/client'

/** @param at - Epoch ms of the broadcast */
export const airTime = (
  at: number,
  locale = 'en',
  timeZone: string = JST_ZONE
): string =>
  new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(at)

/** Moves every hour of the page to the zone of the device. */
export const localizeAirTimes = (
  { timeZone } = Intl.DateTimeFormat().resolvedOptions()
): void => {
  for (const card of document.querySelectorAll<HTMLElement>('[data-tv-air]')) {
    const meta = card.querySelector('[data-tv-meta]')
    if (meta)
      meta.textContent = airTime(
        Number(card.dataset.tvAir),
        pageLocale(),
        timeZone
      )
  }
}

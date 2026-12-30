/**
 * Writes the weekly slots in the viewer's zone.
 *
 * @module domains/anime/components/calendar-season/client/slots
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  formatClock,
  localSlot,
  offsetMinutes,
  WEEKDAY_NAMES,
} from '@anime/utils/calendar-time'

/** Keeps Japan's values in the attributes, so a zone change can rewrite. */
export const paintSlots = (root: ParentNode, zone: string): void => {
  const now = Date.now()
  for (const element of root.querySelectorAll<HTMLElement>('[data-slot-day]')) {
    const { slotDay, slotMinutes } = element.dataset
    if (!slotDay || !slotMinutes) continue
    const slot = localSlot(Number(slotDay), Number(slotMinutes), zone, now)
    const weekday = `${WEEKDAY_NAMES[slot.weekday]}s`
    element.textContent = `${clientText(weekday)} ${formatClock(slot.minutes)}`
  }
}

/** The weekday filter counts the viewer's days: its links carry the zone. */
export const paintWeekdayLinks = (root: ParentNode, zone: string): void => {
  const offset = offsetMinutes(zone, Date.now())
  for (const link of root.querySelectorAll<HTMLAnchorElement>(
    '[data-weekday-link]'
  )) {
    const url = new URL(link.href)
    url.searchParams.set('tz', String(offset))
    link.href = `${url.pathname}${url.search}`
  }
}

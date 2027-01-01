/**
 * Runs the season view.
 *
 * @module domains/anime/components/calendar-season/client/script
 */
import { LIST_APPENDED_EVENT } from '@components/list-feed/controller'
import { ZONE_CHANGE_EVENT } from '@anime/components/calendar-zone/client'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import { paintToday } from '@anime/components/calendar-week/client/hero'
import { zonedParts } from '@anime/utils/calendar-time'
import { mountOnPage } from '@utils/mount-on-page'
import { paintSlots, paintWeekdayLinks } from './slots'
import { bindYearPicker } from './year-picker'

const mount = () => {
  const root = document.querySelector<HTMLElement>('[data-calendar-season]')
  if (!root) return undefined
  const paint = () => {
    const zone = viewerZone()
    paintSlots(root, zone)
    paintWeekdayLinks(document, zone)
    paintToday(zonedParts(Date.now(), zone).date)
  }
  paint()
  document.addEventListener(LIST_APPENDED_EVENT, paint)
  const unbindYear = bindYearPicker(root)
  document.addEventListener(ZONE_CHANGE_EVENT, paint)
  return () => {
    document.removeEventListener(LIST_APPENDED_EVENT, paint)
    unbindYear()
    document.removeEventListener(ZONE_CHANGE_EVENT, paint)
  }
}

export const initCalendarSeason = (): void => {
  mountOnPage('[data-calendar-season]', mount)
}

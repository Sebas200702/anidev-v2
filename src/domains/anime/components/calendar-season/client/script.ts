/**
 * Runs the season view.
 *
 * @module domains/anime/components/calendar-season/client/script
 */
import { ZONE_CHANGE_EVENT } from '@anime/components/calendar-zone/client'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import { paintToday } from '@anime/components/calendar-week/client/hero'
import { zonedParts } from '@anime/utils/calendar-time'
import { mountOnPage } from '@utils/mount-on-page'
import { bindLoadMore } from './load-more'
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
  const unbind = bindLoadMore(root, paint)
  const unbindYear = bindYearPicker(root)
  document.addEventListener(ZONE_CHANGE_EVENT, paint)
  return () => {
    unbind()
    unbindYear()
    document.removeEventListener(ZONE_CHANGE_EVENT, paint)
  }
}

export const initCalendarSeason = (): void => {
  mountOnPage('[data-calendar-season]', mount)
}

/**
 * The day tabs and the kind links for the viewer's week.
 *
 * @module domains/anime/components/calendar-week/client/tabs
 */
import { clientText } from '@shared/i18n/translate/client'
import { dayCoverUrl } from '@anime/components/calendar-week/cover-url'
import type { AgendaDay } from '@anime/utils/calendar-agenda'
import { calendarHref } from '@anime/utils/calendar-url'
import { setPictureSource } from '@components/picture/client'
import { setText } from './read'

export const paintDayTabs = (
  root: HTMLElement,
  days: readonly AgendaDay[],
  selected: string,
  today: string
): void => {
  for (const tab of root.querySelectorAll<HTMLElement>('[data-day-tab]')) {
    const day = days.find((entry) => entry.date === tab.dataset.dayTab)
    if (!day) continue
    tab.toggleAttribute('data-past', day.date < today)
    if (day.date === selected) tab.setAttribute('aria-current', 'date')
    else tab.removeAttribute('aria-current')
    const now = tab.querySelector<HTMLElement>('[data-day-now]')
    if (now) now.hidden = day.date !== today
    const count = day.episodes
    setText(
      tab,
      '[data-day-episodes]',
      count
        ? clientText(count === 1 ? '{count} episode' : '{count} episodes', {
            count,
          })
        : ' '
    )
    const covers = tab.querySelectorAll<HTMLElement>('[data-day-cover]')
    covers.forEach((cover, index) => {
      const url = dayCoverUrl(day.covers[index] ?? '')
      cover.hidden = !url
      const image = cover.querySelector('img')
      if (url && image?.getAttribute('src') !== url) {
        setPictureSource(cover, url)
      }
    })
  }
}

/** A kind switch is a navigation: it keeps the day chosen here. */
export const paintKindLinks = (
  root: HTMLElement,
  week: string,
  day: string
): void => {
  for (const link of root.querySelectorAll<HTMLElement>('[data-kind-tab]')) {
    const kind = link.dataset.kindTab
    link.setAttribute('href', calendarHref({ week, day, kind }))
  }
}

/**
 * Scrolls the phone's day strip so it ends on the selected day.
 *
 * @remarks `scrollIntoView` also scrolled the page down to the strip.
 */
export const showSelectedDay = (root: HTMLElement): void => {
  const tab = root.querySelector('[data-day-tab][aria-current]')
  const strip = tab?.closest('nav')
  if (!tab || !strip) return
  strip.scrollLeft +=
    tab.getBoundingClientRect().right - strip.getBoundingClientRect().right
}

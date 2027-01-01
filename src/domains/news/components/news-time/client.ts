/**
 * Dates in the viewer's zone and relative times. The HTML is cached and the
 * same for everybody, so the server writes UTC and the browser repaints it.
 *
 * @module domains/news/components/news-time/client
 */
import { LOCALES, type Locale } from '@shared/i18n/locales'
import { clientText } from '@shared/i18n/translate/client'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import {
  agoParts,
  longDate,
  monthShort,
  weekdayName,
  zonedDay,
} from '@news/utils/news-dates'
import { LIST_APPENDED_EVENT } from '@components/list-feed/controller'
import { regroupDays } from './days'

const write = (selector: string, text: string, root: ParentNode) => {
  const node = root.querySelector(selector)
  if (node) node.textContent = text
}

const paintTime = (
  time: HTMLTimeElement,
  zone: string,
  now: number,
  locale?: Locale
) => {
  const day = zonedDay(time.dateTime, zone)
  const parts = agoParts(time.dateTime, now, locale)
  if (time.dataset.newsAgo === 'short') {
    const [count, unit] = time.querySelectorAll('span')
    if (!count || !unit) return
    count.textContent = parts?.[0] ?? String(Number(day.slice(8)))
    unit.textContent = parts ? clientText('ago') : monthShort(day, locale)
  } else time.textContent = parts?.[1] ?? longDate(day, locale)
  if (parts) time.title = longDate(day, locale)
}

export const paintNewsTimes = (
  root: ParentNode,
  now: number,
  zone: string,
  locale?: Locale
) => {
  const days = root.querySelector('[data-news-days]')
  if (days) regroupDays(days, zone, now, locale)
  for (const time of root.querySelectorAll<HTMLTimeElement>(
    'time[data-news-ago]'
  )) {
    paintTime(time, zone, now, locale)
  }
  const published = root.querySelector<HTMLTimeElement>(
    'time[data-news-published]'
  )
  if (published) {
    const day = zonedDay(published.dateTime, zone)
    const date = longDate(day, locale)
    published.textContent = clientText('Published {date}', { date })
  }
  const today = zonedDay(now, zone)
  write('[data-news-weekday]', weekdayName(today, locale), root)
  write('[data-news-date]', String(Number(today.slice(8))), root)
  write('[data-news-month]', monthShort(today, locale), root)
  for (const pending of root.querySelectorAll<HTMLElement>(
    '[data-news-zoned]'
  )) {
    pending.dataset.newsZoned = 'done'
  }
}

const paint = () => {
  const { lang } = document.documentElement
  const locale = LOCALES.find(({ tag }) => tag === lang)?.tag
  paintNewsTimes(document, Date.now(), viewerZone(), locale)
}

// Now for the first load, after a swap before the new page shows, and on
// page load for what streamed in later.
paint()
document.addEventListener('astro:after-swap', paint)
document.addEventListener('astro:page-load', paint)
document.addEventListener(LIST_APPENDED_EVENT, paint)

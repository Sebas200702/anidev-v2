/**
 * The day tabs and the kind filter for the viewer's week.
 *
 * @module domains/anime/components/calendar-week/client/tabs
 */
import { dayCoverUrl } from '@anime/components/calendar-week/cover-url'
import type { AgendaDay } from '@anime/utils/calendar-agenda'
import { setPictureSource } from '@components/picture/client'
import { setText } from './read'

const plural = (count: number, word: string) =>
  count === 0 ? ' ' : `${count} ${word}${count === 1 ? '' : 's'}`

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
    setText(tab, '[data-day-episodes]', plural(day.episodes, 'episode'))
    setText(tab, '[data-day-chapters]', plural(day.chapters, 'chapter'))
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

export const paintKindTabs = (
  root: HTMLElement,
  day: AgendaDay,
  kind: string
): void => {
  const counts: Record<string, number> = {
    all: day.episodes + day.chapters,
    anime: day.episodes,
    manga: day.chapters,
  }
  for (const tab of root.querySelectorAll<HTMLElement>('[data-kind-tab]')) {
    const id = tab.dataset.kindTab ?? 'all'
    if (id === kind) tab.setAttribute('aria-current', 'page')
    else tab.removeAttribute('aria-current')
    setText(tab, '[data-kind-count]', String(counts[id]))
  }
}

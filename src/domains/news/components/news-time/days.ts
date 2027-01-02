/**
 * Rebuilds the day sections of the landing with the viewer's days, reusing
 * the server's heading and list items.
 *
 * @module domains/news/components/news-time/days
 */
import type { Locale } from '@shared/i18n/locales'
import { regroupByZone, storyCount } from '@news/utils/news-dates'

const write = (root: Element, selector: string, text: string) => {
  const node = root.querySelector(selector)
  if (node) node.textContent = text
}

export const regroupDays = (
  wrap: Element,
  zone: string,
  now: number,
  locale?: Locale
) => {
  const sections = [...wrap.querySelectorAll<HTMLElement>('[data-news-day]')]
  const items = sections.flatMap((section) => [
    ...section.querySelectorAll('ul > li'),
  ])
  const published = items.map(
    (item) => item.querySelector('time')?.dateTime ?? ''
  )
  const days = regroupByZone(published, zone, now, locale)
  const [template] = sections
  if (!template) return
  const rebuilt = days.map(({ day, label, kanji, indexes }, position) => {
    const section =
      sections[position] ?? (template.cloneNode(true) as HTMLElement)
    const id = `news-day-${day}`
    section.dataset.newsDay = day
    section.dataset.feedGroup = day
    section.setAttribute('aria-labelledby', id)
    section.querySelector('h2')?.setAttribute('id', id)
    write(section, '.section-text', label)
    write(section, '.section-ja', kanji)
    write(section, '.section-tally', storyCount(indexes.length, locale))
    section
      .querySelector('ul')
      ?.replaceChildren(...indexes.flatMap((index) => items[index] ?? []))
    return section
  })
  wrap.replaceChildren(...rebuilt)
}

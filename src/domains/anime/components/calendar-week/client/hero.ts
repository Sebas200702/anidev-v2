/**
 * Today's date and the countdown of the next episode, as the viewer sees
 * them.
 *
 * @module domains/anime/components/calendar-week/client/hero
 */
import {
  NEXT_ART_WIDTHS,
  nextPosterUrl,
} from '@anime/components/calendar-week/cover-url'
import { nextOnAir } from '@anime/utils/calendar-agenda'
import {
  countdownLabel,
  formatClock,
  jstLabelAt,
  monthName,
  weekdayName,
  zonedParts,
} from '@anime/utils/calendar-time'
import { setPictureSource } from '@components/picture/client'
import { toMediaSrcSet } from '@utils/media-variant'
import { readEntries, setText, type PageEntry } from './read'

export const paintToday = (today: string): void => {
  setText(document, '[data-today-weekday]', weekdayName(today))
  setText(document, '[data-today-day]', String(Number(today.slice(8))))
  setText(document, '[data-today-month]', monthName(today).slice(0, 3))
}

const swap = (
  card: HTMLElement,
  selector: string,
  url: string,
  srcset?: string
) => {
  const image = card.querySelector<HTMLImageElement>(selector)
  if (image && image.getAttribute('src') !== url) {
    setPictureSource(image, url, { srcset })
  }
}

/**
 * Shows the next entry of the week; hidden when none is left. In the manga
 * view the card carries the slots itself.
 */
export const paintNextOnAir = (
  entries: PageEntry[],
  now: number,
  zone: string
): void => {
  const card = document.querySelector<HTMLAnchorElement>('[data-next-on-air]')
  if (!card) return
  const next = nextOnAir([...entries, ...readEntries(card)], now)
  card.hidden = !next
  if (!next || next.at === null) return
  const { title = '', art = '', href = '' } = next.element.dataset
  card.href = href
  swap(card, '[data-next-art]', art, toMediaSrcSet(art, NEXT_ART_WIDTHS))
  swap(card, '[data-next-poster]', nextPosterUrl(next.cover))
  const { date, minutes } = zonedParts(next.at, zone)
  setText(card, '[data-next-title]', title)
  setText(card, '[data-next-countdown]', countdownLabel(next.at - now))
  setText(
    card,
    '[data-next-when]',
    `${weekdayName(date)} ${formatClock(minutes)} · ${jstLabelAt(next.at)}`
  )
}

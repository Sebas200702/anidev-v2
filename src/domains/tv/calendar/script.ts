/**
 * Moves the TV calendar to the day and the hour of the viewer.
 *
 * @module domains/tv/calendar/script
 */
import { formatClock, zonedParts } from '@anime/utils/calendar-time'

const moveCard = (card: HTMLElement, timeZone: string): void => {
  const at = Number(card.dataset.tvAt)
  if (!Number.isFinite(at)) return
  const { date, minutes } = zonedParts(at, timeZone)
  const track = document.querySelector(
    `[data-tv-day="${date}"] [data-tv-track]`
  )
  // Before or after the days shown: it belongs to none of them.
  if (!track) return card.remove()
  const meta = card.querySelector('[data-tv-meta]')
  if (meta)
    meta.textContent = [formatClock(minutes), card.dataset.tvNote]
      .filter(Boolean)
      .join(' · ')
  track.append(card)
}

/** Draws the days from today on, in the zone of the device. */
export const localizeTvCalendar = (
  now = Date.now(),
  { timeZone } = Intl.DateTimeFormat().resolvedOptions()
): void => {
  const days = document.querySelectorAll<HTMLElement>('[data-tv-day]')
  if (days.length === 0) return
  const focused = document.activeElement
  const cards = [...document.querySelectorAll<HTMLElement>('[data-tv-at]')]
  for (const card of cards.toSorted(
    (a, b) => Number(a.dataset.tvAt) - Number(b.dataset.tvAt)
  ))
    moveCard(card, timeZone)
  const today = zonedParts(now, timeZone).date
  for (const day of days)
    day.hidden =
      (day.dataset.tvDay ?? '') < today || !day.querySelector('[data-tv-card]')
  // Moving the card with the focus drops it.
  if (focused?.matches('[data-tv-card]') && focused !== document.activeElement)
    document
      .querySelector<HTMLElement>('[data-tv-day]:not([hidden]) [data-tv-card]')
      ?.focus({ preventScroll: true })
}

/** Runs on every TV page; safe to call again. */
export const bindTvCalendar = (): void => {
  const root = document.documentElement
  if (root.dataset.tvCalendar !== undefined) return
  root.dataset.tvCalendar = ''
  localizeTvCalendar()
  document.addEventListener('astro:page-load', () => localizeTvCalendar())
}

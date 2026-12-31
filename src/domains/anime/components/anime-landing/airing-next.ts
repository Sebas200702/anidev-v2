/**
 * Picks the next episodes among those the page carries and writes them in
 * the viewer's time zone.
 *
 * @module domains/anime/components/anime-landing/airing-next
 */
import { clientText } from '@shared/i18n/translate/client'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import { AIRING_SHOWN, dayLabel } from '@anime/utils/airing-next'
import { formatClock, zonedParts, zoneLabel } from '@anime/utils/calendar-time'

const paintRow = (
  row: HTMLElement,
  at: number,
  now: number,
  zone: string
): void => {
  const time = row.querySelector('time')
  if (time) time.textContent = formatClock(zonedParts(at, zone).minutes)
  const day = row.querySelector('[data-airing-day]')
  if (day) day.textContent = dayLabel(at, now, zone)
}

/** @param now - Current moment of the visitor, epoch ms */
export const showAiringNext = (now: number): void => {
  const root = document.querySelector<HTMLElement>('[data-airing-next]')
  if (!root) return
  const zone = viewerZone()
  let shown = 0
  for (const row of root.querySelectorAll<HTMLElement>('li[data-at]')) {
    const at = Number(row.dataset.at)
    row.hidden = at <= now || shown >= AIRING_SHOWN
    if (!row.hidden) shown++
    paintRow(row, at, now, zone)
  }
  const list = root.querySelector<HTMLElement>('ol')
  if (list) list.hidden = shown === 0
  const empty = root.querySelector<HTMLElement>('[data-airing-empty]')
  if (empty) empty.hidden = shown > 0
  const line = root.querySelector('[data-airing-zone]')
  const { city, offset } = zoneLabel(zone, now)
  if (line)
    line.textContent = clientText('Times in your time zone: {city}, {offset}', {
      city,
      offset,
    })
}

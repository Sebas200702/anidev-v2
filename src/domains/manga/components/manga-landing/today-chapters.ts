/**
 * Shows the chapters of the viewer's date, or of the last one before it.
 *
 * @module domains/manga/components/manga-landing/today-chapters
 */
import { pageLocale } from '@shared/i18n/client'
import { clientText } from '@shared/i18n/translate/client'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import { addDays, monthName, zonedParts } from '@anime/utils/calendar-time'

/** @returns `Today`, `Yesterday` or `20 Dec` */
export const dateName = (date: string, today: string): string => {
  if (date === today) return clientText('Today')
  if (date === addDays(today, -1)) return clientText('Yesterday')
  return `${Number(date.slice(8, 10))} ${monthName(date).slice(0, 3)}`
}

/** @param now - Current moment of the visitor, epoch ms */
export const showTodayChapters = (now: number): void => {
  const root = document.querySelector<HTMLElement>('[data-today-chapters]')
  if (!root) return
  const today = zonedParts(now, viewerZone()).date
  const rows = [...root.querySelectorAll<HTMLElement>('li[data-date]')]
  const dates = rows.map((row) => row.dataset.date ?? '')
  dates.sort((a, b) => a.localeCompare(b))
  const picked = dates.findLast((date) => date <= today)
  let total = 0
  for (const row of rows) {
    row.hidden = row.dataset.date !== picked
    if (row.hidden || !picked) continue
    total = Number(row.dataset.total)
    const meta = row.querySelector('[data-card-part="meta"]')
    const text = [row.dataset.chapter, dateName(picked, today)]
    if (meta) meta.textContent = text.filter(Boolean).join(' · ')
  }
  root.hidden = !picked
  const count = root.querySelector('.section-tally')
  if (count) count.textContent = `${total.toLocaleString(pageLocale())} manga`
  const heading = root.querySelector('h2')
  const title = heading?.querySelector('.section-text') ?? heading?.firstChild
  if (title) {
    title.textContent =
      picked === today
        ? clientText('Today’s chapters')
        : clientText('Latest chapters')
  }
  // The rail dims its arrows on scroll, and its length has just changed.
  root.querySelector('[data-rail-track]')?.dispatchEvent(new Event('scroll'))
}

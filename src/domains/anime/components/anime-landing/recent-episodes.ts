/**
 * Shows the episodes that have aired in the last day and says how long ago.
 *
 * @module domains/anime/components/anime-landing/recent-episodes
 */
import { clientText } from '@shared/i18n/translate/client'
const DAY_MS = 86_400_000
const HOUR_MS = 3_600_000

/** @returns `Just now`, `25 min ago` or `7 h ago` */
export const agoLabel = (at: number, now: number): string => {
  const elapsed = now - at
  if (elapsed < 60_000) return clientText('Just now')
  if (elapsed < HOUR_MS)
    return clientText('{count} min ago', {
      count: Math.floor(elapsed / 60_000),
    })
  return clientText('{count} h ago', { count: Math.floor(elapsed / HOUR_MS) })
}

/** @param now - Current moment of the visitor, epoch ms */
export const showRecentEpisodes = (now: number): void => {
  const root = document.querySelector<HTMLElement>('[data-recent-episodes]')
  if (!root) return
  let shown = 0
  for (const row of root.querySelectorAll<HTMLElement>('li[data-at]')) {
    const at = Number(row.dataset.at)
    row.hidden = at > now || now - at >= DAY_MS
    if (row.hidden) continue
    shown++
    const meta = row.querySelector('[data-card-part="meta"]')
    const text = `Ep ${row.dataset.episode} · ${agoLabel(at, now)}`
    if (meta) meta.textContent = text
  }
  root.hidden = shown === 0
  const count = root.querySelector('.section-tally')
  if (count) count.textContent = clientText('{count} in 24 h', { count: shown })
  // The rail dims its arrows on scroll, and its length has just changed.
  root.querySelector('[data-rail-track]')?.dispatchEvent(new Event('scroll'))
}

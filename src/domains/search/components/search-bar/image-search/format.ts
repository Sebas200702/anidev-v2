/**
 * Small formatters of the image-search dialog.
 *
 * @module domains/search/components/search-bar/image-search/format
 */
import { clientText } from '@shared/i18n/translate/client'

/** `75` → `1:15` (a trace.moe scene bound). */
export function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * `{ episode: 5, at: 754 }` → `EP 5 · 12:34` (a scene-index answer);
 * `{ segment: 'op' }` → `Opening`, `{ segment: 'ed' }` → `Ending` (S22).
 */
export function formatSceneMoment(scene: {
  episode?: number
  at?: number
  segment?: 'op' | 'ed'
}): string {
  if (scene.segment)
    return scene.segment === 'op' ? clientText('Opening') : clientText('Ending')
  return `EP ${scene.episode} · ${formatTimestamp(scene.at ?? 0)}`
}

/** `2048` → `2.0 KB`. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** `TV · 2017 · 170 EP`: the facts line of a watch-order entry. */
export function formatWatchMeta(entry: {
  type: string | null
  year: number | null
  episodes: number | null
}): string {
  return [
    entry.type,
    entry.year,
    entry.episodes ? `${entry.episodes} EP` : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

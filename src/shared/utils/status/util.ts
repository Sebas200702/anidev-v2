/**
 * Normalises raw anime/manga statuses into one vocabulary.
 *
 * @module shared/utils/status/util
 * @remarks
 * Pure and framework-free, so the quick-search client script can build the
 * same chip as the `StatusChip` Astro component.
 */
import {
  STATUS_ALIASES,
  STATUS_APPEARANCE,
  STATUS_CHIP_CLASSES,
  STATUS_LABELS,
} from './constants'
import type { CatalogStatus, StatusChipParts } from './types'

/**
 * Maps a raw status to the shared vocabulary.
 *
 * @param raw - Upstream status (`Currently Airing`, `RELEASING`, `on_hiatus`…)
 * @returns The catalog status, or `undefined` when empty or unknown
 *
 * @example
 * ```typescript
 * normalizeStatus('currently_publishing') // 'publishing'
 * normalizeStatus('CANCELLED') // 'discontinued'
 * normalizeStatus(null) // undefined
 * ```
 */
export const normalizeStatus = (
  raw: string | null | undefined
): CatalogStatus | undefined => {
  if (raw == null) return undefined
  const folded = raw.toLowerCase().replace(/[_-]+/g, ' ').trim()
  return STATUS_ALIASES[folded.replace(/\s+/g, ' ')]
}

/**
 * Human label of a status.
 *
 * @param status - A normalised status
 * @returns Sentence-case label (`On hiatus`)
 *
 * @example
 * ```typescript
 * getStatusLabel('not-yet-aired') // 'Not yet aired'
 * ```
 */
export const getStatusLabel = (status: CatalogStatus): string =>
  STATUS_LABELS[status]

/**
 * Describes the chip for a raw status.
 *
 * @param raw - Upstream status
 * @returns Status, label, tone and mark, or `undefined` when unknown
 *
 * @example
 * ```typescript
 * getStatusChipParts('on_hiatus')
 * // { status: 'on-hiatus', label: 'On hiatus', tone: 'warning', mark: 'ring' }
 * ```
 */
export const getStatusChipParts = (
  raw: string | null | undefined
): StatusChipParts | undefined => {
  const status = normalizeStatus(raw)
  if (!status) return undefined
  return { status, label: getStatusLabel(status), ...STATUS_APPEARANCE[status] }
}

/**
 * Full class list of a chip's mark.
 *
 * @param parts - Result of {@link getStatusChipParts}
 * @returns Shape + tone classes, plus the halo for airing titles
 *
 * @example
 * ```typescript
 * const parts = getStatusChipParts(row.status)
 * if (parts) mark.className = getStatusMarkClass(parts)
 * ```
 */
export const getStatusMarkClass = ({
  status,
  tone,
  mark,
}: StatusChipParts): string => {
  const classes: string[] = [
    STATUS_CHIP_CLASSES.mark[mark],
    STATUS_CHIP_CLASSES.tone[tone][mark],
  ]
  if (status === 'airing') classes.push(STATUS_CHIP_CLASSES.halo)
  return classes.join(' ')
}

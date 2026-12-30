/**
 * Right side of the manga meta line: what the settings aside has chosen.
 *
 * @module domains/player/utils/manga-view/summary
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReadingDirection, ReadingMode } from '@player/engines/manga'
import type { FitMode } from '@player/utils/manga-zoom'

const DIRECTION: Record<ReadingDirection, string> = {
  rtl: 'Right to left',
  ltr: 'Left to right',
  vertical: 'Vertical',
}

const MODE: Record<ReadingMode, string> = {
  single: 'Single page',
  double: 'Double page',
  vertical: 'Continuous vertical',
  horizontal: 'Continuous horizontal',
}

const FIT: Record<FitMode, string> = {
  width: 'Width',
  height: 'Height',
  original: 'Original',
}

export interface MangaSummaryInput {
  language: string
  direction: ReadingDirection
  mode: ReadingMode
  fit: FitMode
  zoom: number
}

/**
 * `ES / Double page / Right to left / Width`, as the manga figure draws
 * it, with the zoom when it is not 100%.
 *
 * @example
 * buildMangaSummary({ language: 'en', direction: 'ltr', mode: 'double', fit: 'height', zoom: 2 })
 * // 'EN / Double page / Left to right / Height · 200%'
 */
export const buildMangaSummary = ({
  language,
  direction,
  mode,
  fit,
  zoom,
}: MangaSummaryInput): string => {
  const zoomPart = zoom === 1 ? '' : ` · ${Math.round(zoom * 100)}%`
  return [
    language.toUpperCase(),
    clientText(MODE[mode]),
    clientText(DIRECTION[direction]),
    `${clientText(FIT[fit])}${zoomPart}`,
  ].join(' / ')
}

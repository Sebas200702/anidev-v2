/**
 * Count chips of the banner.
 *
 * @module release/discord/chips
 * @remarks The card engine drops the chips that do not fit on one row, so
 * shorter labels are used when the full ones are too wide. They fit up to
 * three digits per group.
 */
import { monoWidth } from '@seo/services/og-image/template/text'
import type { ReleaseNotes } from '@scripts/release/discord/types'

/** Group, full label and short label. */
const CHIPS: readonly [keyof ReleaseNotes, string, string][] = [
  ['breaking', 'breaking', 'break'],
  ['features', 'new', 'new'],
  ['fixes', 'fixed', 'fix'],
  ['performance', 'faster', 'perf'],
]

/** Gap and chip metrics of the engine's genre chips (`template/slot`). */
const GAP = 12
const chipWidth = (text: string): number => monoWidth(text, 16, 0.16) + 36

const rowWidth = (chips: string[]): number =>
  chips.reduce((total, text) => total + chipWidth(text) + GAP, -GAP)

/** One chip per group with entries, fitting in `width` px. */
export const countChips = (notes: ReleaseNotes, width: number): string[] => {
  const present = CHIPS.filter(([key]) => notes[key].length > 0)
  const full = present.map(([key, label]) => `${notes[key].length} ${label}`)
  return rowWidth(full) <= width
    ? full
    : present.map(([key, , label]) => `${notes[key].length} ${label}`)
}

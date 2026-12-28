/**
 * Waveform and meta line helpers of the music list row.
 *
 * @module domains/search/components/search-song-card/helpers
 */
import {
  WAVEFORM_BAR_PITCH,
  WAVEFORM_BAR_WIDTH,
  WAVEFORM_HEIGHT_PX,
  WAVEFORM_LANE_HEIGHT,
  WAVEFORM_LEVELS,
} from './constants'
import type { SearchResultRow } from '@search/mappers/search-result-row'

const hashSeed = (seed: string): number => {
  let hash = 2166136261
  for (const char of seed) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/**
 * Decorative waveform: one height step per bar, stable for a given song so
 * the shape never changes between renders.
 *
 * @remarks Park–Miller steps from an FNV-1a hash of the seed, eased by a
 * slow sine so neighbouring bars look like one sound.
 */
export const getWaveformLevels = (seed: string, count: number): number[] => {
  let state = (hashSeed(seed) % 2147483646) + 1
  return Array.from({ length: count }, (_, index) => {
    state = (state * 16807) % 2147483647
    const noise = state / 2147483647
    const swell = (Math.sin(index / 4 + (state % 7)) + 1) / 2
    const level = Math.floor((noise * 0.55 + swell * 0.45) * WAVEFORM_LEVELS)
    return Math.min(WAVEFORM_LEVELS - 1, level)
  })
}

/**
 * The waveform as one SVG path: a rectangle per bar, vertically centred in
 * the lane, taller bars for higher levels.
 */
export const getWaveformPath = (
  seed: string,
  count: number
): { path: string; width: number; height: number } => {
  const path = getWaveformLevels(seed, count)
    .map((level, index) => {
      const bar = WAVEFORM_HEIGHT_PX[level] ?? WAVEFORM_HEIGHT_PX[0]
      const y = (WAVEFORM_LANE_HEIGHT - bar) / 2
      return `M${index * WAVEFORM_BAR_PITCH} ${y}h${WAVEFORM_BAR_WIDTH}v${bar}h-${WAVEFORM_BAR_WIDTH}z`
    })
    .join('')
  return {
    path,
    width:
      count * WAVEFORM_BAR_PITCH - (WAVEFORM_BAR_PITCH - WAVEFORM_BAR_WIDTH),
    height: WAVEFORM_LANE_HEIGHT,
  }
}

const THEME_LINE = /^(Opening|Ending|Theme)\b/
const THEME_WORD: Record<string, string> = { OP: 'Opening', ED: 'Ending' }

type MetaRow = Pick<
  SearchResultRow,
  'badge' | 'subtitle' | 'meta' | 'metaLines'
>

/**
 * The row's one meta line: the theme, the artist, then the other facts.
 *
 * @remarks Only `metaLines` can name the theme (`Opening 1`); `meta` alone is
 * the anime title, so the `OP` / `ED` badge words the theme then.
 */
export const getSongMetaLine = ({
  badge,
  subtitle,
  meta,
  metaLines,
}: MetaRow): string => {
  const theme = metaLines?.find((line) => THEME_LINE.test(line))
  const facts = metaLines?.filter((line) => line !== theme) ?? [meta]
  return [theme ?? THEME_WORD[badge ?? ''], subtitle, ...facts]
    .filter(Boolean)
    .join(' · ')
}

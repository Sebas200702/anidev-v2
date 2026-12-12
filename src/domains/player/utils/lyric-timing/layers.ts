/**
 * Language layers of a lyric line: original, romaji and translations.
 *
 * @module domains/player/utils/lyric-timing/layers
 * @remarks
 * The API serves `romaji`, `es`, `en` and a generic `translation` per line,
 * each only when it has them. The view shows the layers the viewer turned on
 * and the track actually has.
 */
import type { LyricLine } from './types'

/** Layers in the order they are drawn under each other. */
export const LYRIC_LAYERS = [
  'original',
  'romaji',
  'es',
  'en',
  'translation',
] as const

/** One language layer of the lyrics. */
export type LyricLayer = (typeof LYRIC_LAYERS)[number]

const getLayerText = (
  line: LyricLine,
  layer: LyricLayer
): string | undefined => (layer === 'original' ? line.text : line[layer])

/** Layers the lines provide; the original is always first. */
export const getAvailableLayers = (lines: LyricLine[]): LyricLayer[] =>
  LYRIC_LAYERS.filter(
    (layer) =>
      layer === 'original' || lines.some((line) => getLayerText(line, layer))
  )

/** Texts of `line` for the active layers; the original when none applies. */
export const getLineLayers = (
  line: LyricLine,
  active: readonly LyricLayer[]
): { layer: LyricLayer; text: string }[] => {
  const shown = LYRIC_LAYERS.flatMap((layer) => {
    const text = active.includes(layer) ? getLayerText(line, layer) : undefined
    return text ? [{ layer, text }] : []
  })
  return shown.length > 0 ? shown : [{ layer: 'original', text: line.text }]
}

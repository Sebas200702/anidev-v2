/**
 * Lyric style: font, size, weight and colours of the lyric view.
 *
 * @module domains/player/services/lyrics/style
 * @remarks
 * Pure helpers. The style reaches the view as CSS variables on the stage
 * root ({@link getLyricsStyleVars}); colours are design-token variables and
 * the fonts are the ones the app already loads, so nothing is downloaded.
 */

/** Font choices; `default` is the body font. */
export const LYRICS_FONTS = ['default', 'serif', 'mono'] as const
/** Weights the view offers. */
export const LYRICS_WEIGHTS = [400, 500, 600, 700, 800] as const
/** Colour choices (design-token swatches). */
export const LYRICS_COLORS = [
  'white',
  'gray',
  'yellow',
  'brand',
  'green',
] as const

/** Karaoke backdrop intensity: `vivid` is the default look. */
export const LYRICS_BACKGROUNDS = ['off', 'subtle', 'vivid'] as const

export type LyricsBackground = (typeof LYRICS_BACKGROUNDS)[number]
export type LyricsFont = (typeof LYRICS_FONTS)[number]
export type LyricsWeight = (typeof LYRICS_WEIGHTS)[number]
export type LyricsColor = (typeof LYRICS_COLORS)[number]

/** How the lyrics are drawn. Sizes are multipliers of the built-in size. */
export interface LyricsStyle {
  font: LyricsFont
  size: number
  weight: LyricsWeight
  activeColor: LyricsColor
  inactiveColor: LyricsColor
  translationSize: number
  translationColor: LyricsColor
  /** Fullscreen karaoke background: off, subtle or vivid. */
  background: LyricsBackground
}

/** Range of {@link LyricsStyle.size}. */
export const LYRICS_SIZE_RANGE = { min: 0.8, max: 1.6, step: 0.1 } as const
/** Range of {@link LyricsStyle.translationSize}. */
export const LYRICS_TRANSLATION_RANGE = {
  min: 0.8,
  max: 1.6,
  step: 0.1,
} as const

/** What the view looked like before it could be customised. */
export const DEFAULT_LYRICS_STYLE: LyricsStyle = {
  font: 'default',
  size: 1,
  weight: 800,
  activeColor: 'white',
  inactiveColor: 'gray',
  translationSize: 1,
  translationColor: 'white',
  background: 'vivid',
}

const FONT_VALUE: Record<LyricsFont, string> = {
  default: 'var(--font-body)',
  serif: 'ui-serif, Georgia, serif',
  mono: 'var(--font-label)',
}

const COLOR_VALUE: Record<LyricsColor, string> = {
  white: 'var(--color-neutral-50)',
  gray: 'var(--color-neutral-400)',
  yellow: 'var(--color-warning)',
  brand: 'var(--color-brand-300)',
  green: 'var(--color-success)',
}

const oneOf = <T extends string | number>(
  value: unknown,
  options: readonly T[],
  fallback: T
): T => (options.includes(value as T) ? (value as T) : fallback)

const inRange = (
  value: unknown,
  { min, max }: { min: number; max: number },
  fallback: number
): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.min(max, Math.max(min, value)) * 10) / 10
    : fallback

/** Validates stored or incoming values field by field; never throws. */
export const normalizeLyricsStyle = (raw: unknown): LyricsStyle => {
  const input = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<
    string,
    unknown
  >
  const defaults = DEFAULT_LYRICS_STYLE
  return {
    font: oneOf(input.font, LYRICS_FONTS, defaults.font),
    size: inRange(input.size, LYRICS_SIZE_RANGE, defaults.size),
    weight: oneOf(input.weight, LYRICS_WEIGHTS, defaults.weight),
    activeColor: oneOf(input.activeColor, LYRICS_COLORS, defaults.activeColor),
    inactiveColor: oneOf(
      input.inactiveColor,
      LYRICS_COLORS,
      defaults.inactiveColor
    ),
    translationSize: inRange(
      input.translationSize,
      LYRICS_TRANSLATION_RANGE,
      defaults.translationSize
    ),
    translationColor: oneOf(
      input.translationColor,
      LYRICS_COLORS,
      defaults.translationColor
    ),
    background: oneOf(
      input.background,
      LYRICS_BACKGROUNDS,
      defaults.background
    ),
  }
}

/** CSS variables the stage root carries; `lyrics.css` consumes them. */
export const getLyricsStyleVars = (
  style: LyricsStyle
): Record<string, string> => ({
  '--lyrics-font-family': FONT_VALUE[style.font],
  '--lyrics-scale': String(style.size),
  '--lyrics-weight': String(style.weight),
  '--lyrics-active-color': COLOR_VALUE[style.activeColor],
  '--lyrics-inactive-color': COLOR_VALUE[style.inactiveColor],
  '--lyrics-inactive-pref': COLOR_VALUE[style.inactiveColor],
  '--lyrics-tr-scale': String(style.translationSize),
  '--lyrics-tr-color': COLOR_VALUE[style.translationColor],
})

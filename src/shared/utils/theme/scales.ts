/**
 * Lightness of every token per colour scheme.
 *
 * @module shared/utils/theme/scales
 * @remarks
 * Light reverses both scales: `neutral-50` is the text and `neutral-950` the
 * page in either scheme. Components written for dark follow without changes.
 */
import { fromOklch, toOklch } from './color'
import type { ColorScheme, ThemeColors } from './types'

export type Tokens = Record<string, string>

type Scale = readonly (readonly [
  token: string,
  lightness: number,
  chroma: number,
])[]

/** Chroma is the one at full intensity. */
const NEUTRALS: Record<ColorScheme, Scale> = {
  dark: [
    ['neutral-950', 0.183, 0.04],
    ['complementary', 0.226, 0.045],
    ['surface-overlay', 0.261, 0.047],
    ['neutral-900', 0.358, 0.05],
    ['neutral-800', 0.391, 0.05],
    ['neutral-700', 0.43, 0.055],
    ['neutral-600', 0.48, 0.05],
    ['neutral-500', 0.535, 0.045],
    ['neutral-400', 0.63, 0.035],
    ['neutral-300', 0.757, 0.025],
    ['neutral-200', 0.86, 0.02],
    ['neutral-100', 0.928, 0.015],
    ['neutral-50', 0.973, 0.012],
  ],
  light: [
    ['neutral-950', 0.928, 0.03],
    ['complementary', 0.99, 0.012],
    ['surface-overlay', 0.965, 0.018],
    ['neutral-900', 0.84, 0.035],
    ['neutral-800', 0.76, 0.04],
    ['neutral-700', 0.68, 0.045],
    ['neutral-600', 0.62, 0.045],
    ['neutral-500', 0.56, 0.04],
    ['neutral-400', 0.49, 0.035],
    ['neutral-300', 0.455, 0.03],
    ['neutral-200', 0.36, 0.03],
    ['neutral-100', 0.26, 0.03],
    ['neutral-50', 0.183, 0.03],
  ],
}

/** Stops that only tint or outline; chroma is a share of the accent's. */
const BRAND_DARK: Scale = [
  ['brand-50', 0.973, 0.07],
  ['brand-100', 0.942, 0.15],
  ['brand-200', 0.887, 0.31],
  ['brand-900', 0.295, 0.6],
  ['brand-950', 0.19, 0.35],
]
const BRAND_LIGHT: Scale = [
  ['brand-50', 0.25, 0.6],
  ['brand-100', 0.33, 0.8],
  ['brand-200', 0.4, 0.9],
  ['brand-900', 0.86, 0.35],
  ['brand-950', 0.9, 0.22],
]

const MID_DARK: Scale = [
  ['brand-300', 0.815, 0.56],
  ['brand-400', 0.735, 0.78],
  ['brand-500', 0.66, 1],
  ['brand-600', 0.58, 1.1],
  ['brand-700', 0.49, 1.1],
  ['brand-800', 0.37, 0.85],
]
/** Yellows, greens and whites turn muddy when darkened: dark text instead. */
const MID_BRIGHT: Scale = [
  ['brand-300', 0.9, 0.7],
  ['brand-400', 0.87, 0.85],
  ['brand-500', 0.83, 1],
  ['brand-600', 0.83, 1],
  ['brand-700', 0.83, 1],
  ['brand-800', 0.72, 1],
]
const BRIGHT_FROM = 0.78
const GRAY_BELOW = 0.03
const INK = '#121212'
const WHITE = '#ffffff'

const midLight = (isGray: boolean): Scale => {
  const base = isGray ? 0.28 : 0.46
  return [
    ['brand-300', base, 1.1],
    ['brand-400', base, 1.1],
    ['brand-500', base + 0.03, 1.1],
    ['brand-600', base + 0.02, 1.1],
    ['brand-700', base, 1.1],
    ['brand-800', base - 0.1, 1],
  ]
}

const build = (scale: Scale, chroma: number, hue: number): Tokens =>
  Object.fromEntries(
    scale.map(([token, lightness, share]) => [
      `--color-${token}`,
      fromOklch(lightness, share * chroma, hue),
    ])
  )

export const buildNeutrals = (
  { hue, intensity }: ThemeColors,
  scheme: ColorScheme
): Tokens => build(NEUTRALS[scheme], intensity / 100, hue)

export const buildBrand = (accent: string, scheme: ColorScheme): Tokens => {
  const [lightness, chroma, hue] = toOklch(accent)
  if (scheme === 'light') {
    return {
      ...build(BRAND_LIGHT, chroma, hue),
      ...build(midLight(chroma < GRAY_BELOW), chroma, hue),
      '--color-on-brand': WHITE,
    }
  }
  const isBright = lightness > BRIGHT_FROM
  return {
    ...build(BRAND_DARK, chroma, hue),
    ...build(isBright ? MID_BRIGHT : MID_DARK, chroma, hue),
    '--color-on-brand': isBright ? INK : WHITE,
  }
}

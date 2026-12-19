/**
 * The colour of the artwork of a page, as an accent for it.
 *
 * @module domains/settings/utils/art-tint/util
 */
import { buildThemeTokens, type ColorScheme } from '@utils/theme'
import {
  type Rgb,
  contrast,
  fromHsl,
  luminance,
  toHex,
  toHsl,
} from './color-math'

const BUCKETS = 24
/** Pixels that are nearly grey, black or white say nothing about the art. */
const MIN_SATURATION = 0.35
const MIN_VALUE = 0.2
const MAX_VALUE = 0.95
/** The accent never gets duller than this, whatever the art average was. */
const MIN_ACCENT_SATURATION = 0.6
/** Contrast the accent keeps with the page, as for text of the interface. */
const MIN_CONTRAST = 4.5
/** Relative luminance of the page in each scheme (dark neutrals, white). */
const SURFACE_LUMINANCE = { dark: 0.012, light: 1 } as const

/**
 * Moves the lightness of a colour, keeping its hue, until it reads on the page.
 */
export const keepContrast = (color: string, scheme: ColorScheme): string => {
  const rgb = [1, 3, 5].map((start) =>
    Number.parseInt(color.slice(start, start + 2), 16)
  ) as Rgb
  const [hue, saturation, start] = toHsl(rgb)
  const step = scheme === 'dark' ? 0.02 : -0.02
  let lightness = start
  let current = rgb
  while (
    contrast(luminance(current), SURFACE_LUMINANCE[scheme]) < MIN_CONTRAST &&
    lightness > 0.05 &&
    lightness < 0.95
  ) {
    lightness += step
    current = fromHsl([hue, saturation, lightness])
  }
  return toHex(current)
}

/**
 * The colour a picture is mostly made of.
 *
 * @remarks
 * Vivid pixels are grouped by hue and the group with the most weight
 * (saturation squared times brightness) wins, so a small vivid area beats a
 * large dull one. Only its pixels are averaged, so two colours never blend
 * into a third one, and the result keeps its hue with at least a fair
 * saturation.
 * @param data - RGBA pixels
 * @returns `#rrggbb`, or `undefined` when there is nothing but greys
 */
export const getArtColor = (data: Uint8ClampedArray): string | undefined => {
  const groups = Array.from({ length: BUCKETS }, () => ({
    weight: 0,
    sum: [0, 0, 0] as Rgb,
  }))
  for (let index = 0; index + 3 < data.length; index += 4) {
    const [r = 0, g = 0, b = 0, alpha = 0] = data.subarray(index, index + 4)
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const saturation = max === 0 ? 0 : (max - min) / max
    const value = max / 255
    if (alpha < 128 || saturation < MIN_SATURATION) continue
    if (value < MIN_VALUE || value > MAX_VALUE) continue
    const [hue = 0] = toHsl([r, g, b])
    const group = groups[Math.floor((hue / 360) * BUCKETS) % BUCKETS]
    if (!group) continue
    const weight = saturation ** 2 * value
    group.weight += weight
    group.sum[0] += r * weight
    group.sum[1] += g * weight
    group.sum[2] += b * weight
  }
  const best = groups.reduce((a, b) => (b.weight > a.weight ? b : a), {
    weight: 0,
    sum: [0, 0, 0] as Rgb,
  })
  if (best.weight === 0) return undefined
  const average = best.sum.map((sum) => sum / best.weight) as Rgb
  const [hue, saturation, lightness] = toHsl(average)
  if (saturation >= MIN_ACCENT_SATURATION) return toHex(average)
  return toHex(fromHsl([hue, MIN_ACCENT_SATURATION, lightness]))
}

/**
 * Style sheet that gives a page the brand colours of `color`.
 *
 * @remarks
 * The neutrals stay the ones of the theme: only the accent follows the art,
 * moved in lightness until it keeps its contrast with the page. `:root:root`
 * wins over the style sheet of the theme.
 */
export const buildTintCss = (color: string, scheme: ColorScheme): string => {
  const accent = keepContrast(color, scheme)
  const tokens = buildThemeTokens({ hue: 0, intensity: 0, accent }, scheme)
  const brand = Object.entries(tokens)
    .filter(([name]) => /^--color-(brand-|on-brand)/.test(name))
    .map(([name, value]) => `${name}:${value}`)
  return `:root:root{${brand.join(';')}}`
}

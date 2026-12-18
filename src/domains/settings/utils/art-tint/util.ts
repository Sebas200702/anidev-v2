/**
 * The colour of the artwork of a page, as an accent for it.
 *
 * @module domains/settings/utils/art-tint/util
 */
import { buildThemeTokens, type ColorScheme } from '@utils/theme'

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

type Rgb = [number, number, number]

const hex = (value: number) =>
  Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, '0')
const toHex = ([r, g, b]: Rgb) => `#${hex(r)}${hex(g)}${hex(b)}`

const toHsl = ([r, g, b]: Rgb): Rgb => {
  const [x, y, z] = [r / 255, g / 255, b / 255]
  const max = Math.max(x, y, z)
  const min = Math.min(x, y, z)
  const lightness = (max + min) / 2
  const delta = max - min
  if (delta === 0) return [0, 0, lightness]
  const saturation = delta / (1 - Math.abs(2 * lightness - 1))
  let hue = 0
  if (max === x) hue = ((y - z) / delta) % 6
  else if (max === y) hue = (z - x) / delta + 2
  else hue = (x - y) / delta + 4
  return [(hue * 60 + 360) % 360, saturation, lightness]
}

const fromHsl = ([hue, saturation, lightness]: Rgb): Rgb => {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
  const middle = chroma * (1 - Math.abs(((hue / 60) % 2) - 1))
  const base = lightness - chroma / 2
  const sector = Math.floor(hue / 60) % 6
  const [r, g, b] = [
    [chroma, middle, 0],
    [middle, chroma, 0],
    [0, chroma, middle],
    [0, middle, chroma],
    [middle, 0, chroma],
    [chroma, 0, middle],
  ][sector] as Rgb
  return [(r + base) * 255, (g + base) * 255, (b + base) * 255]
}

const luminance = ([r, g, b]: Rgb) => {
  const linear = (value: number) => {
    const unit = value / 255
    return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

const contrast = (a: number, b: number) =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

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

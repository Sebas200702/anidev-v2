/**
 * Colour space conversions and contrast for the art tint.
 *
 * @module domains/settings/utils/art-tint/color-math
 */
export type Rgb = [number, number, number]

const hex = (value: number) =>
  Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, '0')
export const toHex = ([r, g, b]: Rgb) => `#${hex(r)}${hex(g)}${hex(b)}`

export const toHsl = ([r, g, b]: Rgb): Rgb => {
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

export const fromHsl = ([hue, saturation, lightness]: Rgb): Rgb => {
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

export const luminance = ([r, g, b]: Rgb) => {
  const linear = (value: number) => {
    const unit = value / 255
    return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

export const contrast = (a: number, b: number) =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

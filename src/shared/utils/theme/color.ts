/**
 * sRGB hex to OKLCH and back.
 *
 * @module shared/utils/theme/color
 * @remarks
 * Equal OKLCH lightness means nearly equal contrast whatever the hue, which
 * is what lets a user pick any colour without breaking the text.
 * @see https://bottosson.github.io/posts/oklab/
 */

/** Lightness 0–1, chroma, hue in degrees. */
export type Oklch = [lightness: number, chroma: number, hue: number]

const CHROMA_STEP = 0.002
const GAMUT_MARGIN = 0.0005

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4

const toGamma = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

export const toOklch = (hex: string): Oklch => {
  const channel = (start: number) =>
    toLinear(Number.parseInt(hex.slice(start, start + 2), 16) / 255)
  const [r, g, b] = [channel(1), channel(3), channel(5)]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, bb),
    (Math.atan2(bb, a) * 180) / Math.PI,
  ]
}

const toLinearRgb = (
  lightness: number,
  chroma: number,
  hue: number
): number[] => {
  const a = chroma * Math.cos(toRadians(hue))
  const b = chroma * Math.sin(toRadians(hue))
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const toChannel = (value: number) =>
  Math.round(toGamma(Math.min(1, Math.max(0, value))) * 255)
    .toString(16)
    .padStart(2, '0')

/**
 * Converts to hex. A colour sRGB cannot show loses chroma until it can, so
 * its lightness (and contrast) stays.
 */
export const fromOklch = (
  lightness: number,
  chroma: number,
  hue: number
): string => {
  let current = chroma
  let rgb = toLinearRgb(lightness, current, hue)
  const isOut = (value: number) =>
    value < -GAMUT_MARGIN || value > 1 + GAMUT_MARGIN
  while (current > 0 && rgb.some(isOut)) {
    current = Math.max(0, current - CHROMA_STEP)
    rgb = toLinearRgb(lightness, current, hue)
  }
  return `#${rgb.map(toChannel).join('')}`
}

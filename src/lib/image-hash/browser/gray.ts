/**
 * Grayscale as sharp/libvips `grayscale()` computes it: Rec.709 luminance of
 * the linearized sRGB values, gamma-encoded again (measured: mean |diff| 0.11
 * grey levels, max 1, against sharp).
 *
 * @module lib/image-hash/browser/gray
 */

const toLinear = (v: number): number => {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

const toGamma = (c: number): number =>
  255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

const LINEAR = Float32Array.from({ length: 256 }, (_, v) => toLinear(v))

/** Gamma-encode LUT over luminance quantized to 4096 steps. */
const GAMMA = Uint8Array.from({ length: 4097 }, (_, i) =>
  Math.round(toGamma(i / 4096))
)

/** Gray of one (r, g, b) triple. */
export const grayOf = (r: number, g: number, b: number): number =>
  GAMMA[
    Math.round(
      (0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b]) * 4096
    )
  ]

/** Gray plane of an interleaved RGB24 raster. */
export const grayPlane = (rgb: Uint8Array, pixels: number): Uint8Array => {
  const out = new Uint8Array(pixels)
  for (let i = 0; i < pixels; i++) {
    out[i] = grayOf(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2])
  }
  return out
}

/**
 * Image sampling helpers of the filter reference scripts.
 *
 * Images are `{ w, h, data }` with `data` an RGBA Float32Array in 0-1, row 0
 * at the top. Reads outside the image clamp to the nearest edge texel.
 */

const clampIndex = (v, max) => Math.min(Math.max(v, 0), max - 1)

/** Returns the RGBA texel at integer coordinates (edge clamped). */
export const at = (image, x, y) => {
  const i = (clampIndex(y, image.h) * image.w + clampIndex(x, image.w)) * 4
  return [
    image.data[i],
    image.data[i + 1],
    image.data[i + 2],
    image.data[i + 3],
  ]
}

/** Bilinear sample at normalized coordinates (texel centres at +0.5). */
export function bilinear(image, u, v) {
  const x = u * image.w - 0.5
  const y = v * image.h - 0.5
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const out = [0, 0, 0, 0]
  for (const [dx, dy, w] of [
    [0, 0, (1 - fx) * (1 - fy)],
    [1, 0, fx * (1 - fy)],
    [0, 1, (1 - fx) * fy],
    [1, 1, fx * fy],
  ]) {
    const p = at(image, x0 + dx, y0 + dy)
    for (let c = 0; c < 4; c++) out[c] += p[c] * w
  }
  return out
}

/**
 * CPU reference of AMD RCAS (`FsrRcasF` of `ffx_fsr1.h` v1.20210629, noise
 * term off) for `check-player-filters.mjs`. Images are `{ w, h, data }` with
 * `data` an RGBA Float32Array in 0-1.
 */

const clampIndex = (v, max) => Math.min(Math.max(v, 0), max - 1)

const at = (image, x, y) => {
  const i = (clampIndex(y, image.h) * image.w + clampIndex(x, image.w)) * 4
  return [image.data[i], image.data[i + 1], image.data[i + 2]]
}

/** Sharpens a whole image; `stops` is the RCAS sharpness (0 = maximum). */
export function rcasReference(image, stops) {
  const con = 2 ** -stops
  const out = {
    w: image.w,
    h: image.h,
    data: new Float32Array(image.data.length),
  }
  for (let y = 0; y < image.h; y++) {
    for (let x = 0; x < image.w; x++) {
      const [b, d, e, f, h] = [
        at(image, x, y - 1),
        at(image, x - 1, y),
        at(image, x, y),
        at(image, x + 1, y),
        at(image, x, y + 1),
      ]
      let lobe = 0
      const lobes = []
      for (let c = 0; c < 3; c++) {
        const mn4 = Math.min(b[c], d[c], f[c], h[c])
        const mx4 = Math.max(b[c], d[c], f[c], h[c])
        const hitMin = Math.min(mn4, e[c]) / (4 * mx4)
        const hitMax = (1 - Math.max(mx4, e[c])) / (4 * mn4 - 4)
        lobes.push(Math.max(-hitMin, hitMax))
      }
      lobe = Math.max(-(0.25 - 1 / 16), Math.min(Math.max(...lobes), 0)) * con
      const rcp = 1 / (4 * lobe + 1)
      for (let c = 0; c < 3; c++) {
        out.data[(y * image.w + x) * 4 + c] =
          (lobe * b[c] + lobe * d[c] + lobe * h[c] + lobe * f[c] + e[c]) * rcp
      }
      out.data[(y * image.w + x) * 4 + 3] = 1
    }
  }
  return out
}

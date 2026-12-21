/**
 * Pure geometry of the degraded query variants (crop, scale, letterbox,
 * subtitle band) used to stress the scene index. Pixels are handled by the
 * caller (sharp); only sizes and positions live here.
 *
 * @module lib/scene-fingerprint/degrade-geometry
 */

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Centered box keeping `share` (0-1] of each side; always inside the frame. */
export const centerCropBox = (w: number, h: number, share: number): Box => {
  const width = Math.min(w, Math.max(1, Math.round(w * share)))
  const height = Math.min(h, Math.max(1, Math.round(h * share)))
  return {
    left: Math.floor((w - width) / 2),
    top: Math.floor((h - height) / 2),
    width,
    height,
  }
}

/** Both sides multiplied by `factor`, rounded, at least 1 px. */
export const scaledSize = (w: number, h: number, factor: number) => ({
  width: Math.max(1, Math.round(w * factor)),
  height: Math.max(1, Math.round(h * factor)),
})

/**
 * Smallest canvas of `aspect` (width / height) that contains the frame, plus
 * where the frame sits on it. The frame is never shrunk.
 */
export const letterboxCanvas = (w: number, h: number, aspect: number): Box => {
  const wide = w / h >= aspect
  const width = wide ? w : Math.round(h * aspect)
  const height = wide ? Math.round(w / aspect) : h
  return {
    width,
    height,
    left: Math.floor((width - w) / 2),
    top: Math.floor((height - h) / 2),
  }
}

/** Bottom 12 % of the frame where burned-in subtitles usually sit. */
export const subtitleBand = (w: number, h: number) => {
  void w
  const height = Math.round(h * 0.12)
  return { top: h - height, height }
}

/** Word widths as shares of the frame width; the gap between words is 2 %. */
const WORDS = [0.12, 0.08, 0.16, 0.1, 0.14, 0.09]
const GAP = 0.02

/** Text-like white segments (one per "word") centered in the subtitle band. */
export const subtitleSegments = (w: number, h: number): Box[] => {
  const band = subtitleBand(w, h)
  const height = Math.max(1, Math.round(band.height * 0.4))
  const top = band.top + Math.floor((band.height - height) / 2)
  const widths = WORDS.map((s) => Math.max(1, Math.round(w * s)))
  const gap = Math.round(w * GAP)
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1)
  let left = Math.max(0, Math.floor((w - total) / 2))
  return widths.map((width) => {
    const seg = { left, top, width: Math.min(width, w - left), height }
    left += width + gap
    return seg
  })
}

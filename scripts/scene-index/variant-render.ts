/**
 * Renders the degraded query variants of one saved JPEG with sharp.
 * Sizes and positions come from `@lib/scene-fingerprint` (unit-tested).
 *
 * @module scripts/scene-index/variant-render
 */
import {
  centerCropBox,
  letterboxCanvas,
  scaledSize,
  subtitleSegments,
} from '@lib/scene-fingerprint'
import sharp from 'sharp'

/** Variant names in report order; `original` is the saved frame itself. */
export const VARIANTS = [
  'original',
  'jpeg60',
  'resize50',
  'crop90',
  'letterbox',
  'subtitle',
] as const
export type VariantName = (typeof VARIANTS)[number]

const subtitleSvg = (w: number, h: number): Buffer => {
  const rects = subtitleSegments(w, h)
    .map(
      (s) =>
        `<rect x="${s.left}" y="${s.top}" width="${s.width}" height="${s.height}" rx="${Math.ceil(s.height / 4)}" fill="#fff" stroke="#000" stroke-width="2"/>`
    )
    .join('')
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${rects}</svg>`
  )
}

/** JPEG bytes of `bytes` degraded as `name` (`original` is not rendered). */
export const renderVariant = async (
  bytes: Uint8Array,
  name: Exclude<VariantName, 'original'>
): Promise<Buffer> => {
  const img = sharp(bytes)
  const { width: w = 0, height: h = 0 } = await img.metadata()
  const q90 = { quality: 90 }
  switch (name) {
    case 'jpeg60':
      return img.jpeg({ quality: 60 }).toBuffer()
    case 'resize50': {
      const s = scaledSize(w, h, 0.5)
      return img.resize(s.width, s.height).jpeg(q90).toBuffer()
    }
    case 'crop90':
      return img
        .extract(centerCropBox(w, h, 0.9))
        .jpeg(q90)
        .toBuffer()
    case 'letterbox': {
      const c = letterboxCanvas(w, h, 4 / 3)
      return img
        .extend({
          top: c.top,
          left: c.left,
          bottom: c.height - h - c.top,
          right: c.width - w - c.left,
          background: '#000',
        })
        .jpeg(q90)
        .toBuffer()
    }
    case 'subtitle':
      return img
        .composite([{ input: subtitleSvg(w, h) }])
        .jpeg(q90)
        .toBuffer()
  }
}

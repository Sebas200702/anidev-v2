import sharp, { type Sharp } from 'sharp'

export type Variant = {
  name: string
  make: (bytes: Uint8Array, w: number, h: number) => Promise<Uint8Array>
}

const jpeg = (img: Sharp, q = 90) => img.jpeg({ quality: q }).toBuffer()

/** Text-like SVG overlay (rendered with the system sans-serif font). */
const textSvg = (
  w: number,
  h: number,
  text: string,
  size: number,
  x: number,
  y: number
) =>
  Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <text x="${x}" y="${y}" font-size="${size}" font-family="sans-serif"
        font-weight="bold" text-anchor="middle" fill="#fff" stroke="#000"
        stroke-width="${Math.max(1, size / 14)}">${text}</text></svg>`
  )

const overlay = (bytes: Uint8Array, svg: Buffer) =>
  jpeg(sharp(bytes).composite([{ input: svg }]))

const crop = (keep: number) => async (b: Uint8Array, w: number, h: number) => {
  const cw = Math.round(w * keep)
  const ch = Math.round(h * keep)
  return jpeg(
    sharp(b).extract({
      left: Math.floor((w - cw) / 2),
      top: Math.floor((h - ch) / 2),
      width: cw,
      height: ch,
    })
  )
}

export const VARIANTS: Variant[] = [
  { name: 'identical', make: async (b) => b },
  { name: 'jpeg-q50', make: async (b) => jpeg(sharp(b), 50) },
  {
    name: 'resize-50%',
    make: async (b, w) => jpeg(sharp(b).resize(Math.round(w / 2))),
  },
  {
    name: 'resize-200%',
    make: async (b, w) => jpeg(sharp(b).resize(w * 2)),
  },
  { name: 'png', make: async (b) => sharp(b).png().toBuffer() },
  {
    name: 'brightness+15%',
    make: async (b) => jpeg(sharp(b).modulate({ brightness: 1.15 })),
  },
  {
    name: 'contrast+20%',
    make: async (b) => jpeg(sharp(b).linear(1.2, -(0.2 * 128))),
  },
  {
    name: 'watermark-5%',
    make: async (b, w, h) => {
      const size = Math.max(8, Math.round(Math.sqrt(0.05 * w * h) / 6))
      return overlay(
        b,
        textSvg(w, h, 'example.com', size, w - size * 3.5, h - size)
      )
    },
  },
  {
    name: 'subtitle-band-12%',
    make: async (b, w, h) => {
      const size = Math.max(10, Math.round(h * 0.07))
      const y = h - Math.round(h * 0.04)
      return overlay(
        b,
        textSvg(w, h, 'I never thought it would end like this', size, w / 2, y)
      )
    },
  },
  {
    name: 'border-5%',
    make: async (b, w, h) => {
      const bw = Math.round(w * 0.05)
      const bh = Math.round(h * 0.05)
      return jpeg(
        sharp(b).extend({
          top: bh,
          bottom: bh,
          left: bw,
          right: bw,
          background: '#808080',
        })
      )
    },
  },
  { name: 'crop-95%', make: crop(0.95) },
  { name: 'crop-90%', make: crop(0.9) },
  { name: 'crop-80%', make: crop(0.8) },
  { name: 'flip-h', make: async (b) => jpeg(sharp(b).flop()) },
  {
    name: 'letterbox-16:9',
    make: async (b, w, h) => {
      const wide = w / h >= 16 / 9
      const cw = wide ? w : Math.ceil((h * 16) / 9)
      const ch = wide ? Math.ceil((w * 9) / 16) : h
      return jpeg(
        sharp(b).resize(cw, ch, {
          fit: 'contain',
          background: '#000000',
        })
      )
    },
  },
]

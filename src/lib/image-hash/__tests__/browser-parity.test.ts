/**
 * Parity of the browser hash core against the indexer pipeline (sharp).
 *
 * @module lib/image-hash/__tests__/browser-parity
 */
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { frameHashes } from '@lib/scene-fingerprint/frame-hashes'
import { computeBrowserHashes } from '@lib/image-hash/browser'
import { phashBits } from '@lib/image-hash/browser/dct-hash'
import { hammingDistance } from '@lib/image-hash/int64'
import { phashFromRaster } from '@lib/image-hash/phash'

const W = 320
const H = 180
const SOURCES = [
  'references/anime_details_reference_01.jpg',
  'references/anime_details_reference_02.jpg',
  'docs/mockups/player/refs/docked-bar-reference.png',
]

/** Mulberry32: deterministic noise. */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const synthetic = (): Map<string, Uint8Array> => {
  const out = new Map<string, Uint8Array>()
  const make = (
    name: string,
    f: (x: number, y: number, i: number) => number[]
  ) => {
    const px = new Uint8Array(W * H * 3)
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        px.set(f(x, y, y * W + x), (y * W + x) * 3)
      }
    }
    out.set(name, px)
  }
  const rand = rng(7)
  make('h-gradient', (x) => [x * 0.8, x * 0.8, 255 - x * 0.8])
  make('v-gradient', (_x, y) => [y * 1.4, 40, 255 - y * 1.4])
  make('diagonal', (x, y) => [(x + y) / 2, (x * 2) % 256, y])
  make('noise', () => [rand() * 255, rand() * 255, rand() * 255])
  make('blocks', (x, y) => {
    const v = ((x >> 5) + (y >> 4)) % 2 ? 230 : 25
    return [v, v * 0.6, 255 - v]
  })
  make('circles', (x, y) => {
    const d = Math.hypot(x - 160, y - 90)
    const v = Math.sin(d / 9) * 127 + 128
    return [v, 255 - v, 128]
  })
  make('dark-flat', (x, y) => [12 + ((x * y) % 7), 10, 14])
  return out
}

/** Crops of the real images at several offsets/zooms, stretched to 320x180. */
const realFrames = async (): Promise<Map<string, Uint8Array>> => {
  const out = new Map<string, Uint8Array>()
  for (const src of SOURCES) {
    const meta = await sharp(await readFile(src)).metadata()
    const iw = meta.width ?? W
    const ih = meta.height ?? H
    for (const [zi, zoom] of [1, 0.7, 0.45].entries()) {
      for (const [oi, o] of [0, 0.5, 1].entries()) {
        const cw = Math.floor(iw * zoom)
        const ch = Math.floor(ih * zoom)
        const buf = await sharp(await readFile(src))
          .extract({
            left: Math.floor((iw - cw) * o),
            top: Math.floor((ih - ch) * (1 - o)),
            width: cw,
            height: ch,
          })
          .resize(W, H, { fit: 'fill' })
          .removeAlpha()
          .raw()
          .toBuffer()
        out.set(`${src.split('/').pop()}#${zi}${oi}`, new Uint8Array(buf))
      }
    }
  }
  return out
}

const toRgba = (rgb: Uint8Array): Uint8ClampedArray => {
  const rgba = new Uint8ClampedArray(W * H * 4)
  for (let i = 0; i < W * H; i++) {
    rgba.set(rgb.subarray(i * 3, i * 3 + 3), i * 4)
    rgba[i * 4 + 3] = 255
  }
  return rgba
}

describe('browser hash core parity with the sharp indexer pipeline', () => {
  it('keeps real frames within a few bits of the indexer hashes', async () => {
    const synth = synthetic()
    const frames = new Map([...synth, ...(await realFrames())])
    const rows: { name: string; p: number; d: number; real: boolean }[] = []
    for (const [name, rgb] of frames) {
      const ref = await frameHashes(rgb, W, H)
      const got = computeBrowserHashes({
        data: toRgba(rgb),
        width: W,
        height: H,
      })
      rows.push({
        name,
        p: hammingDistance(ref.phash, got.phash),
        d: hammingDistance(ref.dhash, got.dhash),
        real: !synth.has(name),
      })
    }
    const stat = (xs: number[]) => ({
      n: xs.length,
      max: Math.max(...xs),
      mean: +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(3),
    })
    const real = rows.filter((r) => r.real)
    const pooled = real.map((r) => r.p + r.d)
    console.info(
      'parity real: phash',
      stat(real.map((r) => r.p)),
      'dhash',
      stat(real.map((r) => r.d)),
      'phash+dhash',
      stat(pooled)
    )
    console.info(
      'parity synthetic (gradients/noise/blocks, tie-prone):',
      JSON.stringify(rows.filter((r) => !r.real).map((r) => [r.name, r.p, r.d]))
    )
    // Combined distance must stay far under SCENE_MAX_DISTANCE (12).
    expect(Math.max(...pooled)).toBeLessThanOrEqual(8)
    expect(stat(pooled).mean).toBeLessThanOrEqual(4)
    // Tie-prone synthetic frames stay far from the 32-bit random expectation.
    for (const r of rows.filter((r) => !r.real)) {
      // A pure vertical gradient leaves most DCT coefficients tied at zero, so
      // its pHash bits follow the engine's rounding (V8 and JSC disagree).
      if (r.name !== 'v-gradient') expect(r.p).toBeLessThanOrEqual(16)
      expect(r.d).toBeLessThanOrEqual(16)
    }
  })

  it('accepts RGB24 input identically to RGBA', async () => {
    const [rgb] = [...(await realFrames()).values()]
    const a = computeBrowserHashes({ data: toRgba(rgb), width: W, height: H })
    const b = computeBrowserHashes({
      data: rgb,
      width: W,
      height: H,
      channels: 3,
    })
    expect(b).toEqual(a)
  })

  it('packs pHash bits exactly like the existing DCT code', () => {
    const rand = rng(3)
    const raster = Uint8Array.from({ length: 1024 }, () => rand() * 255)
    expect(phashBits(raster)).toBe(phashFromRaster(raster))
  })

  it('flattens transparent pixels onto white', () => {
    const rgba = new Uint8ClampedArray(W * H * 4) // fully transparent black
    const white = new Uint8ClampedArray(W * H * 4).fill(255)
    expect(computeBrowserHashes({ data: rgba, width: W, height: H })).toEqual(
      computeBrowserHashes({ data: white, width: W, height: H })
    )
  })
})

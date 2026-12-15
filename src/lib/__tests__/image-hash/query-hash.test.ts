import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import {
  computeImageHashes,
  computeQueryHashes,
  hammingDistance,
  sha256Hex,
} from '@lib/image-hash'

const W = 640
const H = 360

/** Raw RGB scene: gradient plus shapes, sized `W` x `H`. */
const sceneRaw = () => {
  const buf = Buffer.alloc(W * H * 3)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3
      const inCircle = Math.hypot(x - 200, y - 150) < 90
      const inBar = x > 380 && y > 200 && y < 300
      buf[i] = inCircle ? 240 : (x * 3) % 256
      buf[i + 1] = inBar ? 20 : (y * 5) % 256
      buf[i + 2] = ((x + y) * 2) % 256
    }
  }
  return buf
}

const base = () =>
  sharp(sceneRaw(), { raw: { width: W, height: H, channels: 3 } })

const plain = () => base().png().toBuffer()

/** Scene shrunk and centered on a solid canvas of the original size. */
const bordered = (inner: { w: number; h: number }, color: string) =>
  base()
    .resize(inner.w, inner.h, { fit: 'fill' })
    .extend({
      top: Math.floor((H - inner.h) / 2),
      bottom: Math.ceil((H - inner.h) / 2),
      left: Math.floor((W - inner.w) / 2),
      right: Math.ceil((W - inner.w) / 2),
      background: color,
    })
    .png()
    .toBuffer()

const flat = (gray: number) =>
  sharp({
    create: {
      width: 300,
      height: 200,
      channels: 3,
      background: { r: gray, g: gray, b: gray },
    },
  })
    .png()
    .toBuffer()

describe('computeQueryHashes', () => {
  it('returns sha256 of the raw bytes and the original variant first', async () => {
    const bytes = await plain()
    const q = await computeQueryHashes(bytes)
    const ref = await computeImageHashes(bytes)
    expect(q.sha256).toBe(sha256Hex(bytes))
    expect(q.variants[0]).toEqual({
      label: 'original',
      phash: ref.phash,
      dhash: ref.dhash,
    })
  })

  it('has only the original variant for an image without borders', async () => {
    const q = await computeQueryHashes(await plain())
    expect(q.variants.map((v) => v.label)).toEqual(['original'])
  })

  it('adds a trimmed variant close to the clean image for a 5% border', async () => {
    const ref = await computeImageHashes(await plain())
    const q = await computeQueryHashes(
      await bordered(
        { w: Math.round(W * 0.9), h: Math.round(H * 0.9) },
        '#ffffff'
      )
    )
    const trimmed = q.variants.find((v) => v.label === 'trimmed')
    expect(trimmed).toBeDefined()
    expect(
      hammingDistance(trimmed?.phash ?? 0n, ref.phash)
    ).toBeLessThanOrEqual(6)
  })

  it('adds a trimmed variant close to the clean image for 16:9 letterbox bars', async () => {
    // 4:3-ish source inside a 16:9 frame leaves left/right bars.
    const src = await sharp(await plain())
      .resize(480, 360, { fit: 'fill' })
      .png()
      .toBuffer()
    const refSrc = await computeImageHashes(src)
    const framed = await sharp(src)
      .extend({ left: 80, right: 80, background: '#000000' })
      .png()
      .toBuffer()
    const q = await computeQueryHashes(framed)
    const trimmed = q.variants.find((v) => v.label === 'trimmed')
    expect(trimmed).toBeDefined()
    expect(
      hammingDistance(trimmed?.phash ?? 0n, refSrc.phash)
    ).toBeLessThanOrEqual(6)
  })

  it('flags near-uniform images as low information', async () => {
    expect((await computeQueryHashes(await flat(128))).lowInformation).toBe(
      true
    )
    expect((await computeQueryHashes(await flat(0))).lowInformation).toBe(true)
  })

  it('does not flag a normal image as low information', async () => {
    expect((await computeQueryHashes(await plain())).lowInformation).toBe(false)
  })
})

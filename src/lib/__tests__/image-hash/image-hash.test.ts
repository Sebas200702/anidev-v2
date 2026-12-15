import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import {
  computeImageHashes,
  computePerceptualHashes,
  fromSignedInt64,
  hammingDistance,
  sha256Hex,
  toSignedInt64,
} from '@lib/image-hash'

const W = 256
const H = 384

/** Raw RGB scene: gradient plus shapes seeded by `seed`. */
const scene = (seed: number) => {
  const buf = Buffer.alloc(W * H * 3)
  const cx = 60 + seed * 37
  const cy = 90 + seed * 53
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3
      const d = Math.hypot(x - cx, y - cy)
      const inCircle = d < 50 + seed * 9
      const inBar = x > W - 90 - seed * 11 && y > 200 && y < 260 + seed * 20
      buf[i] = inCircle ? 240 : (x * (1 + seed)) % 256
      buf[i + 1] = inBar ? 20 : (y * (2 + seed)) % 256
      buf[i + 2] = ((x + y) * (seed + 1)) % 256
    }
  }
  return sharp(buf, { raw: { width: W, height: H, channels: 3 } })
}

const png = (seed: number) => scene(seed).png().toBuffer()

describe('image-hash', () => {
  it('sha256Hex matches the known digest of raw bytes', () => {
    expect(sha256Hex(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    )
  })

  it('is deterministic and keeps sha256 over the raw input', async () => {
    const bytes = await png(1)
    const a = await computeImageHashes(bytes)
    const b = await computeImageHashes(bytes)
    expect(a).toEqual(b)
    expect(a.sha256).toBe(sha256Hex(bytes))
    expect(a.phash).toBeLessThan(1n << 64n)
    expect(a.dhash).toBeLessThan(1n << 64n)
  })

  it('keeps near-duplicates close (q60 JPEG, 50% resize)', async () => {
    const original = await computePerceptualHashes(await png(1))
    const jpeg = await scene(1).jpeg({ quality: 60 }).toBuffer()
    const half = await scene(1)
      .resize(W / 2)
      .png()
      .toBuffer()
    const fromJpeg = await computePerceptualHashes(jpeg)
    const fromHalf = await computePerceptualHashes(half)
    const d = {
      jpegP: hammingDistance(original.phash, fromJpeg.phash),
      jpegD: hammingDistance(original.dhash, fromJpeg.dhash),
      halfP: hammingDistance(original.phash, fromHalf.phash),
      halfD: hammingDistance(original.dhash, fromHalf.dhash),
    }
    console.log('near-duplicate distances', d)
    for (const v of Object.values(d)) expect(v).toBeLessThanOrEqual(6)
  })

  it('separates clearly different images', async () => {
    const a = await computePerceptualHashes(await png(0))
    const b = await computePerceptualHashes(await png(5))
    const p = hammingDistance(a.phash, b.phash)
    const d = hammingDistance(a.dhash, b.dhash)
    console.log('different-image distances', { p, d })
    expect(p).toBeGreaterThanOrEqual(12)
    expect(d).toBeGreaterThanOrEqual(12)
  })

  it('computes Hamming distance incl. the high bit', () => {
    expect(hammingDistance(0n, 0n)).toBe(0)
    expect(hammingDistance(0b1011n, 0b0001n)).toBe(2)
    expect(hammingDistance(1n << 63n, 0n)).toBe(1)
    expect(hammingDistance(0xffffffffffffffffn, 0n)).toBe(64)
    expect(hammingDistance(-1n, 0n)).toBe(64)
    expect(hammingDistance(toSignedInt64(1n << 63n), 1n << 63n)).toBe(0)
  })

  it('round-trips signed/unsigned int64 with the top bit set', () => {
    const u = 0x8000000000000001n
    const s = toSignedInt64(u)
    expect(s).toBeLessThan(0n)
    expect(fromSignedInt64(s)).toBe(u)
    expect(toSignedInt64(5n)).toBe(5n)
  })
})

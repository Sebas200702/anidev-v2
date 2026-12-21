import { hammingDistance } from '@lib/image-hash'
import { describe, expect, it } from 'vitest'
import { frameHashes } from '@lib/scene-fingerprint/frame-hashes'
import { blocksFrame, gradientFrame, H, W } from './support/frames'

describe('frameHashes', () => {
  it('is deterministic and returns two unsigned 64-bit hashes', async () => {
    const a = await frameHashes(gradientFrame(), W, H)
    const b = await frameHashes(gradientFrame(), W, H)
    expect(a).toEqual(b)
    expect(a.phash).toBeLessThan(1n << 64n)
    expect(a.dhash).toBeLessThan(1n << 64n)
  })

  it('separates different frames', async () => {
    const a = await frameHashes(gradientFrame(), W, H)
    const b = await frameHashes(blocksFrame(), W, H)
    expect(
      hammingDistance(a.phash, b.phash) + hammingDistance(a.dhash, b.dhash)
    ).toBeGreaterThan(0)
  })
})

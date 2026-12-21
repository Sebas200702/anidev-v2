/**
 * The query image is decoded once; every hash variant reuses the raster.
 *
 * @module lib/image-hash/__tests__/query-hash-decode
 */
import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const decodes = vi.hoisted(() => ({ count: 0 }))

vi.mock('sharp', async (orig) => {
  const actual = (await orig<typeof import('sharp')>()).default
  const wrapped = ((input: unknown, ...rest: unknown[]) => {
    const opts = rest[0] as { raw?: unknown } | undefined
    // Only encoded input is a decode; raw pixel buffers are not.
    if (input instanceof Uint8Array && !opts?.raw) decodes.count++
    return (actual as (...a: unknown[]) => unknown)(input, ...rest)
  }) as unknown as typeof actual
  return { default: wrapped }
})

const { computeQueryHashes } = await import('@lib/image-hash/query-hash')

/** 1200x800 image with a bright block and thick black bars (trim fires). */
const bordered = () =>
  sharp({
    create: {
      width: 1200,
      height: 800,
      channels: 3,
      background: '#000000',
    },
  })
    .composite([
      {
        input: {
          create: {
            width: 1200,
            height: 500,
            channels: 3,
            background: '#c04030',
          },
        },
        top: 150,
        left: 0,
      },
    ])
    .png()
    .toBuffer()

describe('computeQueryHashes decoding', () => {
  beforeEach(() => {
    decodes.count = 0
  })

  it('decodes the encoded bytes once for original and trimmed variants', async () => {
    const out = await computeQueryHashes(await bordered())
    decodes.count = 0
    const again = await computeQueryHashes(await bordered())
    expect(again.variants.map((v) => v.label)).toEqual(['original', 'trimmed'])
    expect(decodes.count).toBe(1)
    expect(out.variants).toHaveLength(2)
  })
})

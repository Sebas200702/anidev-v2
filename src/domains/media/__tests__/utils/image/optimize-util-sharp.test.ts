/**
 * Tests for {@link optimizeImageBuffer} and {@link normalizeOptimizeOptions} with real images.
 *
 * @module domains/media/__tests__/utils/image/optimize-util-sharp
 * @remarks
 * Uses `sharp` to synthesize a tiny real image, then exercises the resize + format branches and the
 * {@link ImageTooLargeError} guard. `@media/config` is mocked for the option defaults. Follows the
 * repo TDD/unit-test layout.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import sharp from 'sharp'

vi.mock('@media/config', () => ({
  mediaServiceConfig: {
    defaultQuality: 75,
    defaultFormat: 'webp',
    defaultPlaceholderUrl: 'http://localhost/placeholder.webp',
    supportedMediaTypes: [],
    supportedEntities: [],
  },
}))

import {
  ImageTooLargeError,
  normalizeOptimizeOptions,
  snapWidth,
  optimizeImageBuffer,
  resolveEncoderQuality,
} from '@media/utils/image/optimize-util'

let png: Buffer

beforeAll(async () => {
  png = await sharp({
    create: {
      width: 8,
      height: 8,
      channels: 3,
      background: { r: 200, g: 10, b: 10 },
    },
  })
    .png()
    .toBuffer()
})

describe('optimizeImageBuffer', () => {
  it('encodes to webp by default', async () => {
    const result = await optimizeImageBuffer(png)
    expect(result.mimeType).toBe('image/webp')
    expect(result.buffer.length).toBeGreaterThan(0)
  })

  it('resizes when a width is given', async () => {
    const result = await optimizeImageBuffer(png, { width: 4 })
    const meta = await sharp(result.buffer).metadata()
    expect(meta.width).toBe(4)
  })

  it('encodes to avif with the avif mime type', async () => {
    const result = await optimizeImageBuffer(png, { format: 'avif' })
    expect(result.mimeType).toBe('image/avif')
  })

  it('rejects buffers over the size limit', async () => {
    const tooBig = Buffer.alloc(10 * 1024 * 1024 + 1)
    await expect(optimizeImageBuffer(tooBig)).rejects.toBeInstanceOf(
      ImageTooLargeError
    )
  })
})

describe('normalizeOptimizeOptions', () => {
  it('fills defaults from the media config', () => {
    expect(normalizeOptimizeOptions()).toEqual({
      width: undefined,
      quality: 75,
      format: 'webp',
      source: undefined,
    })
  })

  it('preserves explicitly provided options', () => {
    expect(
      normalizeOptimizeOptions({
        width: 240,
        quality: 90,
        format: 'avif',
        source: 'myanimelist',
      })
    ).toEqual({
      width: 240,
      quality: 90,
      format: 'avif',
      source: 'myanimelist',
    })
  })
})

describe('snapWidth', () => {
  it('rounds up to the next bucket', () => {
    expect(snapWidth(200)).toBe(240)
    expect(snapWidth(16)).toBe(16)
    expect(snapWidth(641)).toBe(960)
    expect(snapWidth(1281)).toBe(1440)
  })

  it('passes through missing, non-positive and oversized widths', () => {
    expect(snapWidth(undefined)).toBeUndefined()
    expect(snapWidth(0)).toBe(0)
    expect(snapWidth(4000)).toBe(4000)
  })
})

describe('AVIF quality scale', () => {
  it('does not weigh more than the WebP at the same requested quality', async () => {
    const width = 256
    const height = 144
    const raw = Buffer.alloc(width * height * 3)
    for (let i = 0; i < raw.length; i += 1) {
      raw[i] = (i * 37 + ((i / 3) % width) * 5 + Math.sin(i / 97) * 90) & 255
    }
    const photo = await sharp(raw, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer()

    const webp = await optimizeImageBuffer(photo, { quality: 75 })
    const avif = await optimizeImageBuffer(photo, {
      quality: 75,
      format: 'avif',
    })

    expect(avif.mimeType).toBe('image/avif')
    expect(avif.buffer.length).toBeLessThanOrEqual(webp.buffer.length)
  })
})

describe('resolveEncoderQuality', () => {
  it('keeps WebP quality as requested', () => {
    expect(resolveEncoderQuality('webp', 70, 320)).toBe(70)
  })

  it('lowers AVIF quality by 25 for large or unresized images', () => {
    expect(resolveEncoderQuality('avif', 70, 1920)).toBe(45)
    expect(resolveEncoderQuality('avif', 70, 640)).toBe(45)
    expect(resolveEncoderQuality('avif', 70)).toBe(45)
  })

  it('keeps the requested quality for small AVIF so chroma survives', () => {
    expect(resolveEncoderQuality('avif', 70, 320)).toBe(70)
    expect(resolveEncoderQuality('avif', 70, 480)).toBe(70)
    expect(resolveEncoderQuality('avif', 70, 160)).toBe(70)
  })

  it('never goes below 1', () => {
    expect(resolveEncoderQuality('avif', 10, 1920)).toBe(1)
  })
})

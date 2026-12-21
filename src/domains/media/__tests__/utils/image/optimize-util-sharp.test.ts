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
  webpEncoderOptions,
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

  it('always encodes WebP, ignoring any other requested format', async () => {
    const result = await optimizeImageBuffer(png, {
      format: 'avif',
    } as never)
    expect(result.mimeType).toBe('image/webp')
    expect((await sharp(result.buffer).metadata()).format).toBe('webp')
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
        format: 'webp',
        source: 'myanimelist',
      })
    ).toEqual({
      width: 240,
      quality: 90,
      format: 'webp',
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

describe('webpEncoderOptions', () => {
  it('uses effort 5 for every width', () => {
    expect(webpEncoderOptions(70, 320).effort).toBe(5)
    expect(webpEncoderOptions(70, 1920).effort).toBe(5)
    expect(webpEncoderOptions(70).effort).toBe(5)
  })

  it('keeps the requested quality for small outputs so chroma survives', () => {
    expect(webpEncoderOptions(70, 320).quality).toBe(70)
    expect(webpEncoderOptions(70, 480).quality).toBe(70)
    expect(webpEncoderOptions(70, 16).quality).toBe(70)
  })

  it('lowers quality by 4 for large or unresized outputs', () => {
    expect(webpEncoderOptions(70, 640).quality).toBe(66)
    expect(webpEncoderOptions(75, 1920).quality).toBe(71)
    expect(webpEncoderOptions(75).quality).toBe(71)
  })

  it('never goes below 1', () => {
    expect(webpEncoderOptions(2, 1920).quality).toBe(1)
  })
})

describe('optimizeImageBuffer encoder tuning', () => {
  it('weighs no more than the previous effort-3 encode at the same quality', async () => {
    const width = 512
    const height = 288
    const raw = Buffer.alloc(width * height * 3)
    for (let i = 0; i < raw.length; i += 1) {
      raw[i] = (i * 37 + ((i / 3) % width) * 5 + Math.sin(i / 97) * 90) & 255
    }
    const photo = await sharp(raw, { raw: { width, height, channels: 3 } })
      .png()
      .toBuffer()
    const previous = await sharp(photo)
      .webp({ quality: 70, effort: 3 })
      .toBuffer()

    const tuned = await optimizeImageBuffer(photo, { quality: 70 })

    expect(tuned.buffer.length).toBeLessThanOrEqual(previous.length)
  })
})

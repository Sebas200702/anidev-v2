/**
 * Unit tests for image normalization before provider calls.
 *
 * @module domains/search/__tests__/services/image-search-normalize
 */

import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import {
  downscaleForLlm,
  normalizeImageInput,
} from '@search/services/image-search/normalize-image'

async function png(width: number, height: number): Promise<Uint8Array> {
  const buf = await sharp({
    create: { width, height, channels: 3, background: '#336699' },
  })
    .png()
    .toBuffer()
  return new Uint8Array(buf)
}

describe('normalizeImageInput', () => {
  it('downsizes a large image to a 1024 px long edge as JPEG', async () => {
    const out = await normalizeImageInput({
      bytes: await png(3000, 1500),
      mimeType: 'image/png',
    })
    const meta = await sharp(out.bytes).metadata()
    expect(out.mimeType).toBe('image/jpeg')
    expect(meta.format).toBe('jpeg')
    expect(meta.width).toBe(1024)
    expect(meta.height).toBe(512)
  })

  it('never upscales a small image', async () => {
    const out = await normalizeImageInput({ bytes: await png(200, 100) })
    const meta = await sharp(out.bytes).metadata()
    expect(meta.width).toBe(200)
    expect(meta.height).toBe(100)
  })

  it('passes URL inputs through unchanged', async () => {
    const input = { url: 'https://example.com/a.jpg' }
    expect(await normalizeImageInput(input)).toBe(input)
  })

  it('passes undecodable bytes through unchanged', async () => {
    const input = { bytes: new Uint8Array([1, 2, 3]), mimeType: 'image/png' }
    expect(await normalizeImageInput(input)).toBe(input)
  })
})

describe('normalizeImageInput dimensions and LLM variant', () => {
  it('reports the normalized width and height', async () => {
    const out = await normalizeImageInput({ bytes: await png(2000, 3000) })
    expect(out.width).toBe(683)
    expect(out.height).toBe(1024)
  })

  it('leaves dimensions unknown for URL inputs', async () => {
    const out = await normalizeImageInput({ url: 'https://x.test/a.png' })
    expect(out.width).toBeUndefined()
    expect(out.height).toBeUndefined()
  })

  it('downscaleForLlm caps the long edge at 512 px', async () => {
    const out = await downscaleForLlm({ bytes: await png(1000, 500) })
    const meta = await sharp(out.bytes).metadata()
    expect(meta.width).toBe(512)
    expect(meta.height).toBe(256)
  })
})

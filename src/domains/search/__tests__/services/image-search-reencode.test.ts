/**
 * No original bytes reach an AI provider: every image is re-encoded, and one
 * that cannot be is not sent.
 *
 * @module domains/search/__tests__/services/image-search-reencode
 */

import { resetWorld } from '@lib/ai/__tests__/support/harness'
import { prompts } from '@lib/ai/__tests__/support/fake-provider'
import { visionLlmSlot } from '@search/services/image-search/vision-slot'
import type { LayerEnv } from '@search/services/image-search/layers'
import { createCascadeState } from '@search/services/image-search/cascade'
import {
  downscaleForLlm,
  normalizeImageInput,
} from '@search/services/image-search/normalize-image'
import { queryImage } from '@search/services/image-search/query-image'
import { imageSearchService } from '@search/services/image-search/service'
import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => {
  const { env } = await import('@lib/ai/__tests__/support/harness')
  // Read when the search service loads.
  env.APP_BASE_URL = 'http://localhost:4321'
  return { env }
})
vi.mock('@lib/cache/client', async () => ({
  redis: (await import('@lib/ai/__tests__/support/fake-redis')).redis,
}))
vi.mock('@lib/ai/providers/model', async () => ({
  createModel: (await import('@lib/ai/__tests__/support/fake-provider'))
    .createModel,
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

const XMP = '<x:xmpmeta xmlns:x="adobe:ns:meta/">secret-xmp</x:xmpmeta>'

const tagged = async () =>
  new Uint8Array(
    await sharp({
      create: { width: 64, height: 64, channels: 3, background: '#336699' },
    })
      .withExif({
        IFD0: { Copyright: 'secret-exif' },
        IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '4/1 36/1 0/1' },
      })
      .withXmp(XMP)
      .jpeg()
      .toBuffer()
  )

const truncated = async () => (await tagged()).slice(0, -40)

/** The frame header claims 30000 x 30000, over the pixel limit. */
const huge = async () => {
  const bytes = Buffer.from(await tagged())
  const frame = bytes.indexOf(Buffer.from([0xff, 0xc0]))
  bytes.writeUInt16BE(30_000, frame + 5)
  bytes.writeUInt16BE(30_000, frame + 7)
  return new Uint8Array(bytes)
}

beforeEach(() => resetWorld())

describe('AI layer images', () => {
  it('re-encodes an upload without metadata, with the result type', async () => {
    const png = await sharp(await tagged())
      .keepMetadata()
      .png()
      .toBuffer()
    const image = await queryImage({
      bytes: new Uint8Array(png),
      mimeType: 'image/png',
    })
    const meta = await sharp(image?.bytes).metadata()
    expect(image?.mediaType).toBe('image/jpeg')
    expect(meta.format).toBe('jpeg')
    expect([meta.exif, meta.xmp, meta.iptc]).toEqual([
      undefined,
      undefined,
      undefined,
    ])
    expect(Buffer.from(image?.bytes ?? []).includes('secret')).toBe(false)
  })

  it.each([
    ['a truncated JPEG', truncated],
    ['an image over the pixel limit', huge],
  ])('never passes on %s', async (_name, make) => {
    const input = { bytes: await make(), mimeType: 'image/jpeg' }
    expect(Buffer.from(input.bytes).includes('secret-exif')).toBe(true)
    expect(await downscaleForLlm(input)).toBeNull()
    expect(await queryImage(input)).toBeNull()

    expect(await normalizeImageInput(input)).toBeNull()

    const searchWithVisionLlm = vi.fn()
    const state = createCascadeState()
    const env = {
      input,
      state,
      providers: { searchWithVisionLlm },
    } as unknown as LayerEnv
    await visionLlmSlot(env, new AbortController().signal)
    expect(searchWithVisionLlm).not.toHaveBeenCalled()
    expect(prompts).toEqual([])
    expect(state).toMatchObject({ layersTried: [], clean: false })
  })

  it.each([
    ['a truncated JPEG', truncated],
    ['an image over the pixel limit', huge],
  ])('answers no match and calls no third party for %s', async (_n, make) => {
    const third = {
      searchTraceMoe: vi.fn(),
      searchAnimeTrace: vi.fn(),
      searchWithVisionLlm: vi.fn(),
    }
    const cacheSet = vi.fn()
    const input = { bytes: await make(), mimeType: 'image/jpeg' }
    for (const mode of ['trace_moe', 'animetrace', 'vision_llm'] as const) {
      const result = await imageSearchService.runSearch(
        { ...input, mode },
        { ...third, cacheGet: async () => null, cacheSet },
        {}
      )
      expect(result).toMatchObject({
        layer: 'none',
        results: [],
        layersTried: [],
      })
    }
    for (const call of Object.values(third)) expect(call).not.toHaveBeenCalled()
    expect(cacheSet).not.toHaveBeenCalled()
  })
})

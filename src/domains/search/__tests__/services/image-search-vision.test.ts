/**
 * Open identification of image search over the AI module.
 *
 * @module domains/search/__tests__/services/image-search-vision
 */

import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  httpError,
  reply,
} from '@lib/ai/__tests__/support/fake-provider'
import { searchWithVisionLlm } from '@search/services/image-search/vision-llm'
import sharp from 'sharp'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@lib/ai/__tests__/support/harness')).env,
}))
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
const jpeg = async () =>
  new Uint8Array(
    await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#336699' },
    })
      .jpeg()
      .toBuffer()
  )
const answer = (over: Record<string, unknown> = {}) =>
  reply(
    JSON.stringify({
      title_romaji: 'Bocchi',
      title_native: 'ぼっち',
      confidence: 0.92,
      ...over,
    })
  )

beforeEach(() => {
  resetWorld()
  vi.clearAllMocks()
  behaviours.set('groq', answer())
})

describe('identification', () => {
  const run = async () => searchWithVisionLlm({ bytes: await jpeg() })

  it('parses the identification into hint and candidate', async () => {
    expect(await run()).toMatchObject({
      configured: true,
      confident: true,
      hint: 'Bocchi',
      identification: {
        titleRomaji: 'Bocchi',
        entryCertainty: 'franchise_only',
      },
      candidates: [{ animeTitle: 'Bocchi', confidence: 'high' }],
    })
  })

  it('needs confidence 0.7 to be confident', async () => {
    behaviours.set('groq', answer({ confidence: 0.69 }))
    expect((await run()).confident).toBe(false)
  })

  it('keeps no identification when every title is null', async () => {
    behaviours.set('groq', answer({ title_romaji: null, title_native: null }))
    const result = await run()
    expect(result.identification).toBeUndefined()
    expect(result.candidates).toEqual([])
  })

  it('is not configured without a vision provider', async () => {
    for (const key of Object.keys(env)) delete env[key]
    expect(await run()).toMatchObject({ configured: false, candidates: [] })
    expect(calls).toEqual([])
  })

  it('reports a spent quota like a missing provider, but not as final', async () => {
    for (const id of ['groq', 'cloudflare', 'openrouter']) {
      behaviours.set(id, httpError(429))
    }
    const result = await run()
    expect(result).toEqual({
      configured: false,
      exhausted: true,
      confident: false,
      candidates: [],
      hint: null,
    })
  })

  it('reports a failure as an error', async () => {
    for (const id of ['groq', 'cloudflare', 'openrouter']) {
      behaviours.set(id, httpError(500))
    }
    expect(await run()).toMatchObject({
      configured: true,
      error: expect.any(String),
    })
  })

  it('reads a fenced answer', async () => {
    const body = '```json\n{"title_romaji":"X","confidence":0.8}\n```'
    behaviours.set('groq', reply(body))
    expect((await run()).hint).toBe('X')
  })

  it('reports malformed JSON from every provider as an error', async () => {
    for (const id of ['groq', 'cloudflare', 'openrouter']) {
      behaviours.set(id, reply('{"title_romaji": "x", oops}'))
    }
    expect(await run()).toMatchObject({ error: 'Vision LLM all-failed' })
  })

  it('starts nothing once aborted', async () => {
    const result = await searchWithVisionLlm(
      { bytes: await jpeg() },
      { signal: AbortSignal.abort() }
    )
    expect(result.error).toBe('aborted')
    expect(calls).toEqual([])
  })

  it('starts nothing without budget for an attempt', async () => {
    const result = await searchWithVisionLlm(
      { bytes: await jpeg() },
      { budgetMs: 100 }
    )
    expect(result.error).toBeDefined()
    expect(calls).toEqual([])
  })
})

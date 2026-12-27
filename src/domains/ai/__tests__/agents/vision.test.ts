/**
 * Vision agents: images next to the input, quota and privacy.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  httpError,
  modelCalls,
} from '@lib/ai/__tests__/support/fake-provider'
import { store } from '@lib/ai/__tests__/support/fake-redis'
import { logger } from '@utils/logger-util'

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
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const definition = {
  name: 'identify',
  instructions: 'Name it.',
  inputSchema: z.object({}),
  outputSchema: z.object({ title: z.string() }),
}
const agent = defineAgent({ ...definition, modality: 'vision' })
const jpeg = { bytes: new Uint8Array([7, 7, 7]), mediaType: 'image/jpeg' }
const run = (count: number) =>
  agent.run({}, { images: Array.from({ length: count }, () => jpeg) })
const quotaKeys = (scope: string) =>
  [...store.keys()].filter((key) => key.startsWith(`ai:quota:${scope}`))

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-26T10:00:05Z'), toFake: ['Date'] })
  resetWorld()
  vi.clearAllMocks()
})
afterEach(() => vi.useRealTimers())

describe('vision agent', () => {
  it('runs on a vision model and reserves tokens for the image', async () => {
    behaviours.set('groq', httpError(500))
    delete env.AI_CLOUDFLARE_API_TOKEN
    delete env.AI_OPENROUTER_API_KEY
    await run(1)
    expect(modelCalls).toEqual(['groq/qwen/qwen3.8-27b'])
    const [key] = quotaKeys('groq/qwen/qwen3.8-27b:tokens:day')
    expect(store.get(key ?? '')?.value).toBeGreaterThan(2048)
  })

  it('skips a model over its image limit without spending quota', async () => {
    expect(await run(4)).toMatchObject({ ok: true, provider: 'cloudflare' })
    expect(calls).toEqual(['cloudflare'])
    expect(quotaKeys('groq')).toEqual([])
  })

  it('serves nine images with text between them', async () => {
    env.AI_GEMINI_API_KEY = 'g'
    const images = Array.from({ length: 9 }, (_, i) => [`Image ${i}:`, jpeg])
    const result = await agent.run(
      {},
      { images: images.flat(), budgetMs: 5000 }
    )
    expect(result).toMatchObject({ ok: true, provider: 'gemini', attempts: 1 })
  })

  it('is unavailable when no model takes the request', async () => {
    expect(await run(6)).toMatchObject({
      ok: false,
      error: { reason: 'unavailable' },
    })
    expect(store.size).toBe(0)
  })

  it.each([
    ['no image', ['only text']],
    ['an unknown type', [{ ...jpeg, mediaType: 'image/svg+xml' }]],
    ['no bytes', [{ ...jpeg, bytes: new Uint8Array() }]],
    ['a URL', [{ bytes: new URL('https://x.test/a'), mediaType: 'image/png' }]],
  ])('rejects %s as invalid input', async (_name, images) => {
    const result = await agent.run({}, { images: images as never })
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'invalid-input' },
    })
    expect(store.size).toBe(0)
  })

  it('keeps image bytes out of logs, records and errors', async () => {
    for (const id of ['groq', 'cloudflare', 'openrouter']) {
      behaviours.set(id, httpError(500))
    }
    const result = await run(1)
    const seen = JSON.stringify([
      vi.mocked(logger.info).mock.calls,
      vi.mocked(logger.warn).mock.calls,
      vi.mocked(logger.error).mock.calls,
      result,
    ])
    expect(seen).not.toMatch(/BwcH|7,7,7|"bytes"/)
  })

  it('does not give images to a text agent', async () => {
    const writer = defineAgent(definition)
    // @ts-expect-error a text agent has no images
    const result = await writer.run({}, { images: [jpeg] })
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'invalid-input' },
    })
    expect(calls).toEqual([])
  })
})

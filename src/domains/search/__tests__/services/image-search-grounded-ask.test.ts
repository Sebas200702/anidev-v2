/**
 * Grounded call of image search over the AI module.
 *
 * @module domains/search/__tests__/services/image-search-grounded-ask
 */

import { env, resetWorld } from '@lib/ai/__tests__/support/harness'
import {
  behaviours,
  calls,
  prompts,
  reply,
} from '@lib/ai/__tests__/support/fake-provider'
import { askGrounded } from '@search/services/image-search/grounded-ask'
import type { GroundedEntry } from '@search/services/image-search/grounded-types'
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

describe('grounded call', () => {
  const thumb = { mimeType: 'image/jpeg', base64: 'AQID' }
  const entries = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      row: { malId: i + 1, title: `T${i}` },
      label: String.fromCharCode(65 + i),
      characters: [],
      image: thumb,
    })) as unknown as GroundedEntry[]
  const options = { timeoutMs: 4000, signal: new AbortController().signal }
  const images = () =>
    JSON.stringify(prompts.at(-1)).split('"type":"file"').length - 1

  beforeEach(() => {
    resetWorld()
    const verdict = reply('{"mal_id":"2","confidence":3,"reason":" ok "}')
    for (const id of ['groq', 'cloudflare', 'gemini'])
      behaviours.set(id, verdict)
  })

  it('parses the verdict tolerantly and reports the tokens', async () => {
    expect(await askGrounded(thumb, entries(2), options)).toEqual({
      verdict: { malId: 2, confidence: 1, reason: 'ok' },
      promptTokens: 100,
      completionTokens: 50,
    })
  })

  it('sends every candidate when a model takes all the images', async () => {
    env.AI_GEMINI_API_KEY = 'g'
    await askGrounded(thumb, entries(8), options)
    expect(calls).toEqual(['gemini'])
    expect(images()).toBe(9)
  })

  it('sends the 4 best candidates when no model takes them all', async () => {
    const result = await askGrounded(thumb, entries(8), options)
    expect(images()).toBe(5)
    expect(JSON.stringify(prompts.at(-1))).not.toContain('Entry E')
    expect(result?.verdict?.malId).toBe(2)
  })

  it('ignores an id that was not sent', async () => {
    behaviours.set('cloudflare', reply('{"mal_id":7,"confidence":1}'))
    behaviours.delete('groq')
    delete env.AI_GROQ_API_KEY
    const result = await askGrounded(thumb, entries(8), options)
    expect(result?.verdict?.malId).toBeNull()
  })

  it('is null without a vision provider', async () => {
    for (const key of Object.keys(env)) delete env[key]
    expect(await askGrounded(thumb, entries(2), options)).toBeNull()
  })
})

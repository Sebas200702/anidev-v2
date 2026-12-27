/**
 * The real SDK adapter over a stubbed `fetch`: request shape and the errors
 * `classify` has to recognize.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { callText } from '@lib/ai/executors/text-call'
import type { ActiveModel } from '@lib/ai/providers'
import { classify } from '@lib/ai/runner/classify'

vi.mock('@config/env', () => ({ env: {} }))

const provider = (
  structuredOutput: ActiveModel['structuredOutput']
): ActiveModel => ({
  provider: 'groq',
  model: 'm',
  modality: 'text',
  structuredOutput,
  limits: [],
  modelLimits: [],
  apiKey: 'k',
  baseUrl: 'https://example.test/v1',
})
const task = {
  instructions: 'Title it.',
  prompt: '"x"',
  schema: z.object({ title: z.string(), note: z.string().optional() }),
  maxOutputTokens: 77,
}
const context = { timeoutMs: 20 }
const completion = (finish = 'stop') =>
  Response.json({
    choices: [
      {
        index: 0,
        message: { role: 'assistant', content: '{"title":"t"}' },
        finish_reason: finish,
      },
    ],
    usage: { prompt_tokens: 5, completion_tokens: 3 },
  })
const failure = () =>
  callText(provider('prompt'), task, context).then(
    () => undefined,
    (error: unknown) => classify(error)
  )

afterEach(() => vi.unstubAllGlobals())

describe('SDK transport', () => {
  it.each(['schema', 'prompt'] as const)(
    'sends a bounded %s request and reads the usage',
    async (mode) => {
      const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
        completion()
      )
      vi.stubGlobal('fetch', fetch)
      const outcome = await callText(provider(mode), task, context)
      expect(outcome).toMatchObject({
        ok: true,
        output: { title: 't' },
        usage: { inputTokens: 5, outputTokens: 3 },
      })
      const body = JSON.parse(String(fetch.mock.calls[0][1].body))
      expect(body.max_tokens).toBe(77)
      expect(body.response_format?.type).toBe(
        mode === 'schema' ? 'json_schema' : undefined
      )
      expect(body.response_format?.json_schema.strict).toBe(
        mode === 'schema' ? false : undefined
      )
    }
  )

  it('sends no authorization header without a key', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
      completion()
    )
    vi.stubGlobal('fetch', fetch)
    const keyless = { ...provider('prompt'), apiKey: undefined }
    await callText(keyless, task, context)
    const headers = new Headers(fetch.mock.calls[0][1].headers)
    expect(headers.has('authorization')).toBe(false)
  })

  it('makes one request and reads retry-after from a 429', async () => {
    const fetch = vi.fn(
      async () =>
        new Response('{}', { status: 429, headers: { 'Retry-After': '7' } })
    )
    vi.stubGlobal('fetch', fetch)
    expect(await failure()).toMatchObject({
      status: 'rate-limited',
      cooldownMs: 7000,
    })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it.each([404, 410])(
    'cools a model that answers %i for long',
    async (code) => {
      vi.stubGlobal('fetch', async () => new Response('', { status: code }))
      expect(await failure()).toMatchObject({
        status: 'rejected',
        cooldownMs: 3_600_000,
        isProviderWide: false,
      })
    }
  )

  it('recognizes the SDK timeout', async () => {
    vi.stubGlobal(
      'fetch',
      (_url: string, { signal }: RequestInit) =>
        new Promise((_, reject) => {
          signal?.addEventListener('abort', () => reject(signal.reason))
        })
    )
    expect(await failure()).toMatchObject({
      status: 'timeout',
      wasReached: true,
    })
  })

  it.each(['ECONNREFUSED', 'ConnectionRefused'])(
    'knows %s never reached the provider',
    async (code) => {
      vi.stubGlobal('fetch', async () => {
        throw new TypeError('fetch failed', {
          cause: Object.assign(new Error('refused'), { code }),
        })
      })
      expect(await failure()).toMatchObject({
        status: 'network-error',
        wasReached: false,
      })
    }
  )
})

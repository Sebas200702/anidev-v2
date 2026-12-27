/**
 * The vision executor: request shape, estimate and what a model accepts.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { executorFor, type TextTask } from '@lib/ai/executors'
import type { ActiveModel } from '@lib/ai/providers'

vi.mock('@config/env', () => ({ env: {} }))

const vision = { maxImages: 2, maxBytes: 6, tokensPerImage: 500 }
const model: ActiveModel = {
  provider: 'gemini',
  model: 'm',
  modality: 'vision',
  structuredOutput: 'schema',
  limits: [],
  modelLimits: [],
  vision,
  apiKey: 'k',
  baseUrl: 'https://example.test/v1',
}
const jpeg = { bytes: new Uint8Array([1, 2, 3]), mediaType: 'image/jpeg' }
const task: TextTask<{ title: string }> = {
  instructions: 'Name it.',
  prompt: '{}',
  schema: z.object({ title: z.string() }),
  maxOutputTokens: 10,
  images: [jpeg],
}
const executor = () => {
  const found = executorFor<{ title: string }>('vision')
  if (!found) throw new Error('no vision executor')
  return found
}
const accepts = (images: TextTask<unknown>['images'], target = model) =>
  executor().accepts?.({ ...task, images }, target)

afterEach(() => vi.unstubAllGlobals())

const send = async (images: TextTask<unknown>['images']) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({
      choices: [
        {
          index: 0,
          message: { role: 'assistant', content: '{"title":"t"}' },
          finish_reason: 'stop',
        },
      ],
      usage: { prompt_tokens: 5, completion_tokens: 3 },
    })
  )
  vi.stubGlobal('fetch', fetch)
  const outcome = await executor().call(
    model,
    { ...task, images },
    { timeoutMs: 100 }
  )
  const body = JSON.parse(String(fetch.mock.calls[0]?.[1].body))
  return { outcome, body }
}

const url = 'data:image/jpeg;base64,AQID'

describe('vision request', () => {
  it('sends the input and one image as inline data', async () => {
    const { outcome, body } = await send([jpeg])
    expect(outcome).toMatchObject({ ok: true, output: { title: 't' } })
    expect(body.messages.at(-1).content).toEqual([
      { type: 'text', text: '{}' },
      { type: 'image_url', image_url: { url } },
    ])
    expect(body.response_format.type).toBe('json_schema')
  })

  it('keeps the order of images and the text between them', async () => {
    const { body } = await send(['Query:', jpeg, 'Image A:', jpeg, 'Which?'])
    const content = body.messages.at(-1).content as { type: string }[]
    expect(content.map((part) => part.type)).toEqual([
      'text',
      'text',
      'image_url',
      'text',
      'image_url',
      'text',
    ])
  })
})

describe('vision estimate', () => {
  it('adds the tokens of each image and the text between them', () => {
    const one = executor().estimate(task, model)
    const two = executor().estimate(
      { ...task, images: [jpeg, 'x'.repeat(30), jpeg] },
      model
    )
    expect(one.inputTokens).toBeGreaterThan(500)
    expect((two.inputTokens ?? 0) - (one.inputTokens ?? 0)).toBe(510)
  })
})

describe('what a model accepts', () => {
  it('takes images up to its count and bytes', () => {
    expect(accepts([jpeg, jpeg])).toBe(true)
  })

  it('refuses more images or more bytes', () => {
    expect(accepts([jpeg, jpeg, jpeg])).toBe(false)
    const big = { ...jpeg, bytes: new Uint8Array(7) }
    expect(accepts([big])).toBe(false)
  })

  it('refuses a type it does not take', () => {
    const only = { ...model, vision: { ...vision, mediaTypes: ['image/png'] } }
    expect(accepts([jpeg], only)).toBe(false)
  })

  it('refuses a model without vision', () => {
    expect(accepts([jpeg], { ...model, vision: undefined })).toBe(false)
  })
})

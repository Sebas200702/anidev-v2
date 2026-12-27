/**
 * Output limits: reasoning allowance, cut responses and the estimate.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { textExecutor } from '@lib/ai/executors/text'
import { callText } from '@lib/ai/executors/text-call'
import type { ActiveModel } from '@lib/ai/providers'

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
afterEach(() => vi.unstubAllGlobals())

describe('output limits', () => {
  it.each(['schema', 'prompt'] as const)(
    'treats a %s response cut by length as invalid',
    async (mode) => {
      vi.stubGlobal('fetch', async () => completion('length'))
      expect(await callText(provider(mode), task, context)).toMatchObject({
        ok: false,
        usage: { inputTokens: 5, outputTokens: 3 },
      })
    }
  )

  it('adds the reasoning allowance and asks for low effort', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
      completion()
    )
    vi.stubGlobal('fetch', fetch)
    const reasoning = {
      ...provider('schema'),
      reasoningTokens: 100,
      reasoningEffort: 'low' as const,
    }
    await callText(reasoning, task, context)
    const body = JSON.parse(String(fetch.mock.calls[0][1].body))
    expect(body.max_tokens).toBe(177)
    expect(body.reasoning_effort).toBe('low')
    const estimate = textExecutor().estimate(task, reasoning)
    expect(estimate.outputTokens).toBe(177)
  })

  it('estimates from the bytes of everything sent', () => {
    const japanese = { ...task, instructions: 'あ'.repeat(300) }
    const { inputTokens } = textExecutor().estimate(
      japanese,
      provider('prompt')
    )
    expect(inputTokens).toBeGreaterThan(
      Buffer.byteLength(japanese.instructions) / 3 + 30
    )
  })
})

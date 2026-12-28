/** A direct answer: reasoning off and JSON mode, where a provider entry says. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { callText } from '@lib/ai/executors/text-call'
import { activeModels } from '@lib/ai/providers'

vi.mock('@config/env', () => ({
  env: { AI_ZAI_API_KEY: 'k', AI_COHERE_API_KEY: 'k' },
}))

const task = {
  instructions: 'Title it.',
  prompt: '"x"',
  schema: z.object({ title: z.string() }),
  maxOutputTokens: 77,
}
const bodyOf = async (provider: string, direct?: boolean) => {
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
  const model = activeModels().find((one) => one.provider === provider)
  if (!model) throw new Error(`no ${provider}`)
  await callText(model, { ...task, direct }, { timeoutMs: 1000 })
  return JSON.parse(String(fetch.mock.calls[0][1].body))
}

afterEach(() => vi.unstubAllGlobals())

describe('a direct answer', () => {
  it('turns reasoning of zai off and asks for JSON', async () => {
    expect(await bodyOf('zai', true)).toMatchObject({
      thinking: { type: 'disabled' },
      response_format: { type: 'json_object' },
    })
  })

  it('asks cohere for JSON, its model refusing to stop reasoning', async () => {
    const body = await bodyOf('cohere', true)
    expect(body).toMatchObject({ response_format: { type: 'json_object' } })
    expect(body).not.toHaveProperty('reasoning_effort')
  })

  it.each(['zai', 'cohere'])(
    'changes nothing of %s for other jobs',
    async (p) => {
      const body = await bodyOf(p)
      for (const key of ['thinking', 'reasoning_effort', 'response_format']) {
        expect(body).not.toHaveProperty(key)
      }
    }
  )
})

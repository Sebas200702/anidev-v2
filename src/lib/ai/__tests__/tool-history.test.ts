/**
 * Tool conversations against the refusals Groq and Cohere answered in the live
 * trial, and Gemini's signatures; the real SDK adapter over a stubbed `fetch`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { callWithTools } from '@lib/ai/executors/tool-call'
import type { ActiveModel } from '@lib/ai/providers'
import { cohere } from '@lib/ai/providers/entries/cohere'
import { gemini } from '@lib/ai/providers/entries/gemini'
import { groq } from '@lib/ai/providers/entries/groq'
import type { ProviderDefinition } from '@lib/ai/providers/types'

vi.mock('@config/env', () => ({ env: {} }))

type Body = {
  messages: Record<string, unknown>[]
  tools?: unknown[]
  tool_choice?: unknown
}

const GROQ_REFUSAL =
  "'messages.2' : for 'role:assistant' the following must be satisfied[('messages.2' : property 'reasoning_content' is unsupported)]"
const COHERE_REFUSAL =
  'invalid request: tool_choice is not supported for this model'

const refuse = (message: string) =>
  Response.json(
    { error: { message, type: 'invalid_request_error' } },
    { status: 400 }
  )

const completion = (message: object, finish: string) =>
  Response.json({
    choices: [{ index: 0, message, finish_reason: finish }],
    usage: { prompt_tokens: 5, completion_tokens: 3 },
  })

const asked = (extra: object = {}) =>
  completion(
    {
      role: 'assistant',
      reasoning: 'I need the tool.',
      tool_calls: [
        {
          id: 'call-1',
          type: 'function',
          function: { name: 'lookup', arguments: '{"id":41}' },
          ...extra,
        },
      ],
    },
    'tool_calls'
  )

const answered = () =>
  completion({ role: 'assistant', content: '{"code":"K"}' }, 'stop')

/** Answers like `provider` did, and records each request. */
const serve = (provider: ProviderDefinition, extra?: object) => {
  const bodies: Body[] = []
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as Body
    bodies.push(body)
    const hasReasoning = body.messages.some((m) => 'reasoning_content' in m)
    if (provider.id === 'groq' && hasReasoning) return refuse(GROQ_REFUSAL)
    if (provider.id === 'cohere' && body.tool_choice === 'none') {
      return refuse(COHERE_REFUSAL)
    }
    return bodies.length === 1 ? asked(extra) : answered()
  })
  return bodies
}

const run = (provider: ProviderDefinition) => {
  const { models, ...rest } = provider
  const model = {
    ...rest,
    ...models[0],
    provider: provider.id,
    model: models[0].id,
    modelLimits: [],
    apiKey: 'k',
    baseUrl: 'https://example.test/v1',
  } as ActiveModel
  const tool = {
    name: 'lookup',
    description: 'Looks up.',
    inputSchema: { type: 'object', properties: { id: { type: 'integer' } } },
    call: async () => '{"code":"K"}',
  }
  const task = {
    instructions: 'Use the tool.',
    prompt: 'code?',
    schema: z.object({ code: z.string() }),
    maxOutputTokens: 50,
    tools: [tool],
    maxSteps: 2,
  }
  return callWithTools(model, task, { timeoutMs: 1000 })
}

afterEach(() => vi.unstubAllGlobals())

describe('tool history', () => {
  it('sends Groq no reasoning back', async () => {
    const bodies = serve(groq)
    expect(await run(groq)).toMatchObject({ ok: true, output: { code: 'K' } })
    expect(bodies).toHaveLength(2)
  })

  it('gives Cohere no tools on the last step, not a tool choice', async () => {
    const bodies = serve(cohere)
    expect(await run(cohere)).toMatchObject({ ok: true })
    expect(bodies[0].tools).toHaveLength(1)
    expect(bodies[1].tools).toBeUndefined()
    expect(bodies[1].tool_choice).toBeUndefined()
  })

  it('returns the thought signature to Gemini', async () => {
    const signature = { google: { thought_signature: 'sig' } }
    const bodies = serve(gemini, { extra_content: signature })
    expect(await run(gemini)).toMatchObject({ ok: true })
    const sent = JSON.stringify(bodies[1].messages)
    expect(sent).toContain('"thought_signature":"sig"')
    expect(bodies[1].tool_choice).toBe('none')
  })
})

/**
 * Scripted language models, one per provider, built on the SDK mock.
 */
import { APICallError } from 'ai'
import { MockLanguageModelV4 } from 'ai/test'

type Generate = () => Promise<unknown>

export const calls: string[] = []
export const behaviours = new Map<string, Generate>()

export const reply =
  (text: string, input = 100, output = 50): Generate =>
  async () => ({
    content: [{ type: 'text', text }],
    finishReason: { unified: 'stop', raw: undefined },
    usage: {
      inputTokens: { total: input, noCache: input },
      outputTokens: { total: output, text: output },
    },
    warnings: [],
  })

export const httpError =
  (
    statusCode: number,
    headers: Record<string, string> = {},
    responseBody?: string
  ): Generate =>
  async () => {
    throw new APICallError({
      message: 'secret-prompt leaked by the provider',
      url: 'https://example.test',
      requestBodyValues: {},
      statusCode,
      responseHeaders: headers,
      responseBody,
    })
  }

export const throws =
  (error: unknown): Generate =>
  async () => {
    throw error
  }

/** `provider/model` of each call. */
export const modelCalls: string[] = []

interface Target {
  provider: string
  model: string
}

/** What each call was sent. */
export const prompts: unknown[] = []

export const createModel = ({ provider, model }: Target) =>
  new MockLanguageModelV4({
    doGenerate: async (options) => {
      prompts.push(options.prompt)
      calls.push(provider)
      modelCalls.push(`${provider}/${model}`)
      const behaviour =
        behaviours.get(`${provider}/${model}`) ??
        behaviours.get(provider) ??
        reply('{"title":"ok"}')
      return (await behaviour()) as never
    },
  })

/** A step that asks for tools instead of answering. */
export const toolCalls =
  (...calls: [name: string, input: unknown][]): Generate =>
  async () => ({
    content: calls.map(([toolName, input], i) => ({
      type: 'tool-call',
      toolCallId: `call-${i}`,
      toolName,
      input: JSON.stringify(input),
    })),
    finishReason: { unified: 'tool-calls', raw: undefined },
    usage: {
      inputTokens: { total: 10, noCache: 10 },
      outputTokens: { total: 5, text: 5 },
    },
    warnings: [],
  })

/** One behaviour per call; the last one repeats. */
export const steps = (...list: Generate[]): Generate => {
  let next = 0
  return () => list[Math.min(next++, list.length - 1)]()
}

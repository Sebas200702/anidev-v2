/** The agent with one tool that the tool loop specs run. */
import { vi } from 'vitest'
import { z } from 'zod'
import { defineAgent } from '@ai/agents'
import { defineTool } from '@ai/tools'
import { prompts, toolCalls } from '@lib/ai/__tests__/support/fake-provider'
import { store } from '@lib/ai/__tests__/support/fake-redis'
import { resetWorld } from '@lib/ai/__tests__/support/harness'

export const service = vi.fn(async (_: { id: number }) => ({ title: 'Bebop' }))
export const lookup = defineTool({
  name: 'lookup',
  description: 'Looks a title up.',
  inputSchema: z.object({ id: z.number() }),
  outputSchema: z.object({ title: z.string() }),
  run: service,
})
export const agent = defineAgent({
  name: 'writer',
  instructions: 'Write a title.',
  inputSchema: z.object({ topic: z.string() }),
  outputSchema: z.object({ title: z.string() }),
  tools: ['lookup'],
  limits: { maxSteps: 3 },
})
export const run = () => agent.run({ topic: 'anime' }, { tools: [lookup] })
export const ask = toolCalls(['lookup', { id: 1 }])
export const sent = (at: number) => JSON.stringify(prompts[at])
export const counter = (name: string) =>
  store.get(`ai:quota:groq/openai/gpt-oss-120b:${name}:day:2026-12-26`)?.value

export const startWorld = () => {
  vi.useFakeTimers({ now: new Date('2026-12-26T10:00:05Z'), toFake: ['Date'] })
  resetWorld()
  service.mockClear()
  service.mockResolvedValue({ title: 'Bebop' })
}

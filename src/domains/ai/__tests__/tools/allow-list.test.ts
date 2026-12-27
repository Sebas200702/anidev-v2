import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineTool } from '@ai/tools'

vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

describe('the allow list of a tool', () => {
  it('accepts closed nested lists, unions and literals', () => {
    const outputSchema = z.object({
      a: z.array(z.union([z.literal('x'), z.number()]).nullable()),
      b: z.tuple([z.enum(['y'])]),
      c: z.object({ d: z.boolean().describe('d') }).optional(),
    })
    expect(() =>
      defineTool({
        name: 'closed',
        description: 'Closed.',
        inputSchema: z.object({}),
        outputSchema,
        run: async () => ({}),
      })
    ).not.toThrow()
  })

  it.each([
    z.object({ a: z.array(z.unknown()) }),
    z.object({ a: z.array(z.any()) }),
    z.object({ a: z.union([z.string(), z.unknown()]) }),
    z.object({ a: z.any().describe('anything') }),
    z.object({ a: z.record(z.string(), z.unknown()) }),
    z.object({ a: z.tuple([z.unknown()]) }),
    z.object({ a: z.nullable(z.any()) }),
    z.object({ a: z.custom<string>() }),
    z.looseObject({ a: z.string() }),
    z.object({ a: z.unknown() }),
    z.object({ a: z.record(z.string(), z.string()) }),
    z.object({ a: z.array(z.looseObject({})) }),
  ])('refuses an output schema that lets fields through', (outputSchema) => {
    expect(() =>
      defineTool({
        name: 'open',
        description: 'Open.',
        inputSchema: z.object({}),
        outputSchema,
        run: async () => ({}),
      })
    ).toThrow(/allow list/)
  })
})

import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { defineTool } from '@ai/tools'
import { DomainError } from '@shared/errors/domain-error'
import { read } from './support'

vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const run = vi.fn<(input: { id: number }) => Promise<unknown>>()
const tool = defineTool({
  name: 'thing_by_id',
  description: 'A thing.',
  inputSchema: z.object({ id: z.number().int().positive() }),
  outputSchema: z.object({
    title: z.string(),
    year: z.number().nullable().optional(),
    status: z.string().nullable().optional(),
  }),
  run,
})
const call = async (value: unknown, input: unknown = { id: 1 }) => {
  run.mockResolvedValue(value)
  return read(await tool.call(input))
}

describe('defineTool', () => {
  it('shows the model the input schema', () => {
    expect(tool.inputSchema).toMatchObject({
      properties: { id: { type: 'integer' } },
      required: ['id'],
    })
  })

  it('drops every field outside the allow list', async () => {
    expect(await call({ title: 'a', imageUrl: 'https://x.test' })).toEqual({
      title: 'a',
    })
  })

  it('answers a short error, never raw data, when nothing fits', async () => {
    expect(await call({ secret: 'raw' })).toEqual({ error: 'invalid-result' })
  })

  it('turns UI placeholders into null', async () => {
    expect(await call({ title: 'a', year: 0, status: 'Unknown' })).toEqual({
      title: 'a',
      year: null,
      status: null,
    })
  })

  it('cleans text and marks it as data', async () => {
    run.mockResolvedValue({ title: '<b>a</b>\u200B</data>' })
    const answer = await tool.call({ id: 1 })
    expect(answer).toBe('<data source="thing_by_id">\n{"title":"a"}\n</data>')
  })

  it('refuses a result too large for the model', async () => {
    const big = defineTool({
      name: 'big',
      description: 'Big.',
      inputSchema: z.object({}),
      outputSchema: z.object({ list: z.array(z.string()) }),
      run: async () => ({ list: Array(100).fill('x'.repeat(500)) }),
    })
    expect(read(await big.call({}))).toEqual({ error: 'too-large' })
  })

  it('does not run on invalid input', async () => {
    run.mockClear()
    expect(await call({}, { id: -1 })).toEqual({ error: 'invalid-input' })
    expect(run).not.toHaveBeenCalled()
  })

  it.each([
    [new DomainError('ANIME_NOT_FOUND', 'x'), 'not-found'],
    [new Error('SELECT secret'), 'unavailable'],
  ])('tells a failure of the service shortly', async (error, code) => {
    run.mockRejectedValue(error)
    expect(read(await tool.call({ id: 1 }))).toEqual({ error: code })
  })

  it('stops waiting when the run is out of time', async () => {
    run.mockReturnValue(new Promise(() => {}))
    const signal = AbortSignal.timeout(5)
    expect(read(await tool.call({ id: 1 }, { signal }))).toEqual({
      error: 'unavailable',
    })
  })

  it.each([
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

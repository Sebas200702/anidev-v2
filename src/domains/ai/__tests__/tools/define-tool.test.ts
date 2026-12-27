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
    chapters: z.number().nullable().optional(),
    score: z.number().optional(),
    status: z.string().nullable().optional(),
  }),
  zeroMeansUnknown: ['year', 'chapters'],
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
    const found = { title: 'a', year: 0, chapters: 0, status: 'Unknown' }
    expect(await call({ ...found, score: 0 })).toEqual({
      title: 'a',
      year: null,
      chapters: null,
      status: null,
      score: 0,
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

  it('handles a late failure of a run that was already aborted', async () => {
    // Not a `vi.fn`: it would handle the rejection by itself.
    const late = defineTool({
      name: 'late',
      description: 'Late.',
      inputSchema: z.object({}),
      outputSchema: z.object({}),
      run: () => Promise.reject(new Error('late')),
    })
    const signal = AbortSignal.abort()
    expect(read(await late.call({}, { signal }))).toEqual({
      error: 'unavailable',
    })
  })

  it('answers a timeout of its own', async () => {
    const slow = defineTool({
      name: 'slow',
      description: 'Slow.',
      inputSchema: z.object({}),
      outputSchema: z.object({}),
      timeoutMs: 5,
      run: () => new Promise(() => {}),
    })
    expect(read(await slow.call({}))).toEqual({ error: 'timeout' })
  })
})

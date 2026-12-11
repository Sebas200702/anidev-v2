/**
 * Tests for the generic random-query runner used by the dynamic home.
 *
 * @module shared/__tests__/utils/random-query
 * @remarks
 * `random` and `fetch` are injected, so every draw, relaxation and sample is
 * deterministic.
 */
import { runRandomQuery, type RandomQuerySpec } from '@utils/random-query'
import { describe, expect, it, vi } from 'vitest'

interface Params {
  limit: number
  sort: string
  genre?: string
  yearFrom?: number
  yearTo?: number
}

const constant = (value: number) => () => value

const range = (count: number) => Array.from({ length: count }, (_, i) => i)

const spec = (
  fetch: RandomQuerySpec<Params, number>['fetch'],
  overrides: Partial<RandomQuerySpec<Params, number>> = {}
): RandomQuerySpec<Params, number> => ({
  base: { limit: 24, sort: 'popularity' },
  draws: [
    { options: [{ genre: 'Action' }, { genre: 'Drama' }] },
    { options: [{ yearFrom: 2000, yearTo: 2012 }], chance: 0.5 },
  ],
  fetch,
  minItems: 3,
  take: 2,
  ...overrides,
})

describe('runRandomQuery', () => {
  it('merges one option per draw over the base params', async () => {
    const fetch = vi.fn(async () => range(10))

    const result = await runRandomQuery(spec(fetch), constant(0))

    expect(fetch).toHaveBeenCalledWith({
      limit: 24,
      sort: 'popularity',
      genre: 'Action',
      yearFrom: 2000,
      yearTo: 2012,
    })
    expect(result.drawn).toEqual({
      genre: 'Action',
      yearFrom: 2000,
      yearTo: 2012,
    })
  })

  it('skips a draw whose chance fails', async () => {
    const fetch = vi.fn(async () => range(10))

    const result = await runRandomQuery(spec(fetch), constant(0.9))

    expect(result.drawn).toEqual({ genre: 'Drama' })
  })

  it('drops the last draw, then the next, while too few items come back', async () => {
    const fetch = vi.fn(async (params: Params) =>
      params.genre ? range(1) : range(5)
    )

    const result = await runRandomQuery(spec(fetch), constant(0))

    expect(fetch).toHaveBeenCalledTimes(3)
    expect(result.drawn).toEqual({})
    expect(result.params).toEqual({ limit: 24, sort: 'popularity' })
  })

  it('avoids options already marked as used, then marks its own', async () => {
    const used = new Set<string>()
    const fetch = vi.fn(async () => range(10))

    const first = await runRandomQuery(spec(fetch, { used }), constant(0))
    const second = await runRandomQuery(spec(fetch, { used }), constant(0))

    expect(first.drawn.genre).toBe('Action')
    expect(second.drawn.genre).toBe('Drama')
  })

  it('falls back to every option once all are used', async () => {
    const used = new Set(['{"genre":"Action"}', '{"genre":"Drama"}'])
    const fetch = vi.fn(async () => range(10))

    const { drawn } = await runRandomQuery(spec(fetch, { used }), constant(0))

    expect(drawn.genre).toBe('Action')
  })
})

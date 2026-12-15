/**
 * Unit tests for S12 Vision LLM title resolution (order and year tie-break).
 *
 * @module domains/search/__tests__/services/image-search-llm-resolve
 */

import type { AnimeDB } from '@anime/types'
import {
  extractYear,
  rankByYear,
  resolveIdentification,
} from '@search/services/image-search/llm-step'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))

const row = (malId: number, year: number | null) =>
  ({ malId, year }) as unknown as AnimeDB
const id = (over: Record<string, unknown> = {}) => ({
  titleRomaji: 'Romaji',
  titleEnglish: 'English',
  titleNative: 'ネイティブ',
  seasonOrYear: null,
  confidence: 0.9,
  ...over,
})

describe('extractYear', () => {
  it('finds a 4-digit year anywhere in the text', () => {
    expect(extractYear('Season 2, 2019')).toBe(2019)
    expect(extractYear('Season 2')).toBeNull()
    expect(extractYear(null)).toBeNull()
  })
})

describe('rankByYear', () => {
  it('puts the row of the matching year first, keeping the rest in order', () => {
    const rows = [row(1, 2010), row(2, 2019), row(3, 2021)]
    expect(rankByYear(rows, 2019).map((r) => r.malId)).toEqual([2, 1, 3])
    expect(rankByYear(rows, null)).toBe(rows)
  })
})

describe('resolveIdentification', () => {
  it('tries native alone first, then romaji and english together', async () => {
    const find = vi.fn(async (titles: string[]) =>
      titles.includes('Romaji') ? [row(7, 2020)] : []
    )
    const rows = await resolveIdentification(find, id())
    expect(find.mock.calls).toEqual([[['ネイティブ']], [['Romaji', 'English']]])
    expect(rows.map((r) => r.malId)).toEqual([7])
  })

  it('stops at the native match and skips null titles', async () => {
    const find = vi.fn(async () => [row(1, 2000)])
    await resolveIdentification(find, id())
    expect(find).toHaveBeenCalledTimes(1)

    find.mockClear()
    await resolveIdentification(find, id({ titleNative: null }))
    expect(find.mock.calls).toEqual([[['Romaji', 'English']]])
  })

  it('ranks the row whose year matches season_or_year first', async () => {
    const find = async () => [row(1, 2013), row(2, 2019), row(3, 2022)]
    const rows = await resolveIdentification(
      find,
      id({ seasonOrYear: 'Season 3 (2019)' })
    )
    expect(rows.map((r) => r.malId)).toEqual([2, 1, 3])
  })

  it('returns an empty list when nothing matches', async () => {
    expect(await resolveIdentification(async () => [], id())).toEqual([])
  })
})

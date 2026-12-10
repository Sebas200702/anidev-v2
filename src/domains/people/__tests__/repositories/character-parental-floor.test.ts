/**
 * Parental `safe` floor composed into the character search and profile queries.
 *
 * @module domains/people/__tests__/repositories/character-parental-floor
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  captureWhere,
  containsChunk,
} from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { select, execute, floor } = vi.hoisted(() => ({
  select: vi.fn(),
  execute: vi.fn(),
  floor: { sentinel: {} as unknown, set: {} as unknown },
}))
vi.mock('@db/client', () => ({ db: { select, execute } }))
vi.mock('@people/repositories/shared/safe-character', () => ({
  safeCharacterSql: () => floor.sentinel,
  safeCharacterIdSql: () => floor.set,
}))

const { characterSearchRepository } = await import(
  '@people/repositories/character-search'
)
const { characterProfileRepository } = await import(
  '@people/repositories/character-profile'
)

beforeEach(() => vi.clearAllMocks())

describe('character repositories apply the floor', () => {
  it('on the profile lookup', async () => {
    const { chain, wheres } = captureWhere([])
    select.mockReturnValue(chain)

    await characterProfileRepository.getCharacter(1)

    expect(containsChunk(wheres.at(-1), floor.sentinel)).toBe(true)
  })

  it('on the search page', async () => {
    execute.mockResolvedValue({ rows: [] })

    await characterSearchRepository.search({ query: 'ab', page: 1, limit: 5 })

    expect(containsChunk(execute.mock.calls.at(-1)?.[0], floor.sentinel)).toBe(
      true
    )
  })

  it('on the search count', async () => {
    execute.mockResolvedValue({ rows: [{ total: 0 }] })

    await characterSearchRepository.count('ab')

    expect(containsChunk(execute.mock.calls.at(-1)?.[0], floor.sentinel)).toBe(
      true
    )
  })

  it('on the browse page and its count (set-based floor)', async () => {
    execute.mockResolvedValue({ rows: [{ total: 0 }] })

    await characterSearchRepository.search({ page: 1, limit: 5 })
    expect(containsChunk(execute.mock.calls.at(-1)?.[0], floor.set)).toBe(true)

    await characterSearchRepository.count({ role: ['Main'] })
    expect(containsChunk(execute.mock.calls.at(-1)?.[0], floor.set)).toBe(true)
  })
})

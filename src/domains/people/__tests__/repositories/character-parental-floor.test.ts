/**
 * Parental `safe` floor composed into the character search and profile queries.
 *
 * @module domains/people/__tests__/repositories/character-parental-floor
 */
import { PgDialect } from 'drizzle-orm/pg-core'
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
  floor: { sentinel: {} as unknown },
}))
vi.mock('@db/client', () => ({ db: { select, execute } }))
vi.mock('@people/repositories/shared/safe-character', () => ({
  safeCharacterSql: () => floor.sentinel,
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

  it('on the search page, its count and the browse list (stored flag)', async () => {
    execute.mockResolvedValue({ rows: [{ total: 0 }] })
    const flagged = () =>
      new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0]).sql

    await characterSearchRepository.search({ query: 'ab', page: 1, limit: 5 })
    expect(flagged()).toContain('"character"."is_safe"')
    await characterSearchRepository.count('ab')
    expect(flagged()).toContain('"character"."is_safe"')
    await characterSearchRepository.search({ page: 1, limit: 5 })
    expect(flagged()).toContain('"character"."is_safe"')
    await characterSearchRepository.count({ role: ['Main'] })
    expect(flagged()).toContain('"character"."is_safe"')
  })
})

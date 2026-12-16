/**
 * Home trending repository: first row per pick, tagged failures.
 *
 * @module domains/search/__tests__/repositories/home-trending-repository
 */
import type { SQL } from 'drizzle-orm'
import { PgDialect } from 'drizzle-orm/pg-core'
import { InfraError } from '@shared/errors/app-error'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }))
vi.mock('@db/client', () => ({ db: { execute } }))

const { homeTrendingRepository: repo } = await import(
  '@search/repositories/home-trending'
)

const picks = [
  ['getAnime', '[HOME_TRENDING]', () => repo.getAnime()],
  ['getManga', '[HOME_TRENDING]', () => repo.getManga()],
  ['getCharacter', '[HOME_TRENDING]', () => repo.getCharacter()],
  ['getMusic', '[HOME_TRENDING]', () => repo.getMusic(21)],
  ['getArtist', '[HOME_TRENDING]', () => repo.getArtist()],
  ['getStudio', '[HOME_TRENDING]', () => repo.getStudio()],
  ['getMagazine', '[HOME_TRENDING]', () => repo.getMagazine()],
  ['getStaff', '[HOME_TRENDING]', () => repo.getStaff()],
] as const

describe('homeTrendingRepository character pick', () => {
  beforeEach(() => execute.mockReset())

  it('applies the parental floor to the picked character', async () => {
    execute.mockResolvedValueOnce({ rows: [] })
    await repo.getCharacter()
    const { sql } = new PgDialect().sqlToQuery(
      execute.mock.calls[0]?.[0] as SQL
    )
    expect(sql).toContain('FROM manga_character mc')
    expect(sql).toContain('ch.mal_id')
    expect(sql).not.toContain('"character"."mal_id"')
  })
})

describe('homeTrendingRepository', () => {
  beforeEach(() => execute.mockReset())

  it.each(picks)('%s returns the first row only', async (_n, _t, call) => {
    execute.mockResolvedValueOnce({ rows: [{ id: 1 }, { id: 2 }] })
    await expect(call()).resolves.toEqual({ id: 1 })
    expect(execute).toHaveBeenCalledTimes(1)
  })

  it.each(picks)(
    '%s resolves undefined without candidates',
    async (_n, _t, call) => {
      execute.mockResolvedValueOnce({ rows: [] })
      await expect(call()).resolves.toBeUndefined()
    }
  )

  it.each(picks)('%s tags database failures', async (_n, tag, call) => {
    execute.mockRejectedValueOnce(new Error('boom'))
    const error = await call().catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(InfraError)
    expect((error as Error).message).toContain(tag)
  })
})

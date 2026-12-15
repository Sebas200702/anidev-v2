/**
 * Parental `safe` floor of the single-anime query.
 *
 * @module domains/anime/__tests__/repositories/anime-parental-floor
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  captureWhere,
  renderWhere,
} from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))

const { animeRepository } = await import('@anime/repositories/anime')

beforeEach(() => vi.clearAllMocks())

describe('animeRepository.getAnimeByMalId', () => {
  it('excludes adult anime through the stored flag', async () => {
    const { chain, wheres } = captureWhere([])
    select.mockReturnValue(chain)

    await animeRepository.getAnimeByMalId(1)

    const { sql } = renderWhere(wheres[0])
    expect(sql).toContain('NOT "anime"."is_adult"')
  })
})

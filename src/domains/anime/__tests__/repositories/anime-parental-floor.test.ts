/**
 * Parental `safe` floor of the single-anime query.
 *
 * @module domains/anime/__tests__/repositories/anime-parental-floor
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { select } from '@/test-utils/select-db-env'
import {
  captureWhere,
  renderWhere,
} from '@shared/__tests__/helpers/drizzle-capture'

await vi.hoisted(() => import('@/test-utils/select-db-env'))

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

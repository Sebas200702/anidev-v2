/**
 * Parental floor of the batch anime lookup used by related works.
 *
 * @module domains/anime/__tests__/repositories/anime-many-floor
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

beforeEach(() => {
  vi.clearAllMocks()
})

describe('animeRepository.getManyAnimeByMalIds', () => {
  it('applies the rating and adult-genre floor in the query', async () => {
    const { chain, wheres } = captureWhere([])
    select.mockReturnValue(chain)

    await animeRepository.getManyAnimeByMalIds([1, 2])

    const { sql, params } = renderWhere(wheres[0] as never)
    expect(sql).toContain('anime_genre')
    expect(params).toEqual(
      expect.arrayContaining([1, 2, 'Rx - Hentai', 'Hentai', 'Erotica'])
    )
  })
})

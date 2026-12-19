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

const { select } = await vi.hoisted(async () =>
  (await import('@/test-utils/db-select-harness')).createSelectHarness()
)
vi.mock('@db/client', () => ({ db: { select } }))

const { animeRepository } = await import('@anime/repositories/anime')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('animeRepository.getManyAnimeByMalIds', () => {
  it('applies the stored adult floor in the query', async () => {
    const { chain, wheres } = captureWhere([])
    select.mockReturnValue(chain)

    await animeRepository.getManyAnimeByMalIds([1, 2])

    const { sql, params } = renderWhere(wheres[0] as never)
    expect(sql).toContain('NOT "anime"."is_adult"')
    expect(sql).not.toContain('anime_genre')
    expect(params).toEqual(expect.arrayContaining([1, 2]))
  })
})

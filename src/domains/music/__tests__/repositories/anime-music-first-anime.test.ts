/**
 * Tests for {@link animeMusicRepository.findFirstAnimeByMusicIds}.
 *
 * @module domains/music/__tests__/repositories/anime-music-first-anime
 * @remarks
 * The Drizzle client is mocked with a recording chain. Covers the single
 * `DISTINCT ON (music_id)` query for a whole page, the empty-id guard and the
 * `dbError` catch.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  chainRecording,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { selectDistinctOn } = vi.hoisted(() => ({ selectDistinctOn: vi.fn() }))
vi.mock('@db/client', () => ({ db: { selectDistinctOn } }))
vi.mock('drizzle-orm', async (orig) =>
  (await import('@shared/__tests__/helpers/drizzle-mock')).withColumnOperators(
    await orig<typeof import('drizzle-orm')>(),
    ['eq', 'inArray']
  )
)

const { animeMusicRepository } = await import('@music/repositories/anime-music')

const frieren = { musicId: 12476, malId: 52991, title: 'Sousou no Frieren' }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('animeMusicRepository.findFirstAnimeByMusicIds', () => {
  it('loads one anime per music id in a single query', async () => {
    const { chain, calls } = chainRecording([frieren])
    selectDistinctOn.mockReturnValue(chain)

    const rows = await animeMusicRepository.findFirstAnimeByMusicIds([
      12476, 9721,
    ])

    expect(rows).toEqual([frieren])
    expect(selectDistinctOn).toHaveBeenCalledTimes(1)
    expect(calls.where?.[0]).toEqual({ inArray: ['music_id', [12476, 9721]] })
  })

  it('skips the query for an empty id list', async () => {
    expect(await animeMusicRepository.findFirstAnimeByMusicIds([])).toEqual([])
    expect(selectDistinctOn).not.toHaveBeenCalled()
  })

  it('wraps database failures in an InfraError', async () => {
    selectDistinctOn.mockImplementation(throwOnQuery)
    await expect(
      animeMusicRepository.findFirstAnimeByMusicIds([1])
    ).rejects.toBeInstanceOf(InfraError)
  })
})

import { animeRelatedService } from '@anime/services/anime-related'
import { tvListService } from '@tv/services/tv-list'
import { userListService } from '@user/services/user-list'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    APP_BASE_URL: 'http://localhost:4321',
    DATABASE_URL: 'postgres://localhost/test',
  },
}))

describe('tv list', () => {
  afterEach(() => vi.restoreAllMocks())

  it('groups by status, newest first, without empty rows', async () => {
    vi.spyOn(userListService, 'list').mockResolvedValue([
      { animeId: 1, status: 'watching', updatedAt: '2026-01-01' },
      { animeId: 2, status: 'watching', updatedAt: '2026-02-01' },
      { animeId: 3, status: 'completed', updatedAt: '2026-01-01' },
    ] as never)
    const related = vi
      .spyOn(animeRelatedService, 'getRelatedCards')
      // 3 is no longer in the catalog.
      .mockResolvedValue(
        [1, 2].map((malId) => ({
          malId,
          title: `${malId}`,
          imageUrl: '',
        })) as never
      )
    const groups = await tvListService.getByStatus('me', [
      'watching',
      'completed',
      'dropped',
    ])
    expect(related).toHaveBeenCalledWith([2, 1, 3])
    expect(groups.map(({ status }) => status)).toEqual(['watching'])
    expect(groups[0]?.items.map(({ href }) => href)).toEqual([
      '/tv/anime/2',
      '/tv/anime/1',
    ])
  })
})

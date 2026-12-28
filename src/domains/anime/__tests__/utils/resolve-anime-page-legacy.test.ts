/**
 * v1 `/anime/<Title>_<id>` paths: the parsed id feeds the anime resolver.
 *
 * @module domains/anime/__tests__/utils/resolve-anime-page-legacy
 */
import { DomainError, InfraError } from '@shared/errors/app-error'
import { parseLegacySlugId } from '@utils/entity-route'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { getAnimeDetails } = vi.hoisted(() => ({ getAnimeDetails: vi.fn() }))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails },
}))

const { resolveAnimePage } = await import('@anime/utils/resolve-anime-page')

const resolveLegacy = (segment: string) =>
  resolveAnimePage({
    malId: parseLegacySlugId(segment)?.toString() ?? segment,
  })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('resolveAnimePage with a v1 path', () => {
  it('redirects to the canonical slug URL in one hop', async () => {
    getAnimeDetails.mockResolvedValue({
      value: { malId: 19157, slug: 'youkai-watch' },
    })
    expect(await resolveLegacy('Youkai-Watch_19157')).toEqual({
      kind: 'redirect',
      location: '/anime/19157/youkai-watch',
    })
    expect(getAnimeDetails).toHaveBeenCalledWith(19157)
  })

  it('keeps unknown ids not-found and infra failures degraded', async () => {
    getAnimeDetails.mockRejectedValueOnce(
      new DomainError('ANIME_NOT_FOUND' as never, 'missing')
    )
    expect(await resolveLegacy('Title_34261')).toEqual({ kind: 'not-found' })
    getAnimeDetails.mockRejectedValueOnce(
      new InfraError('DB_ERROR' as never, 'db down')
    )
    expect(await resolveLegacy('Title_34261')).toEqual({ kind: 'degraded' })
  })

  it('keeps malformed segments not-found without querying', async () => {
    for (const segment of ['_19157', 'Title_007', 'Title-19157', 'abc']) {
      expect(await resolveLegacy(segment)).toEqual({ kind: 'not-found' })
    }
    expect(getAnimeDetails).not.toHaveBeenCalled()
  })
})

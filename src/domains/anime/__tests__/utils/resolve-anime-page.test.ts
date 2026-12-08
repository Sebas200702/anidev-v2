import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { getAnimeDetails } = vi.hoisted(() => ({ getAnimeDetails: vi.fn() }))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails },
}))

const { resolveAnimePage } = await import('@anime/utils/resolve-anime-page')

const anime = { malId: 1, slug: 'cowboy-bebop', title: 'Cowboy Bebop' }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('resolveAnimePage', () => {
  it('returns not-found without querying when malId is invalid', async () => {
    expect(await resolveAnimePage({ malId: '1.5' })).toEqual({
      kind: 'not-found',
    })
    expect(await resolveAnimePage({ malId: '9999999999' })).toEqual({
      kind: 'not-found',
    })
    expect(getAnimeDetails).not.toHaveBeenCalled()
  })

  it('redirects when slug is omitted or stale', async () => {
    getAnimeDetails.mockResolvedValue({ value: anime, isStale: false })

    expect(await resolveAnimePage({ malId: '1' })).toEqual({
      kind: 'redirect',
      location: '/anime/1/cowboy-bebop',
    })
    expect(await resolveAnimePage({ malId: '1', slug: 'old-slug' })).toEqual({
      kind: 'redirect',
      location: '/anime/1/cowboy-bebop',
    })
  })

  it('returns ok when malId and slug match', async () => {
    getAnimeDetails.mockResolvedValue({ value: anime, isStale: false })

    expect(
      await resolveAnimePage({ malId: '1', slug: 'cowboy-bebop' })
    ).toEqual({ kind: 'ok', anime, tab: 'overview' })
  })

  it('returns not-found without querying for an unknown tab', async () => {
    expect(
      await resolveAnimePage({ malId: '1', slug: 'cowboy-bebop', tab: 'bogus' })
    ).toEqual({ kind: 'not-found' })
    expect(getAnimeDetails).not.toHaveBeenCalled()
  })

  it('returns ok with the requested tab', async () => {
    getAnimeDetails.mockResolvedValue({ value: anime, isStale: false })

    expect(
      await resolveAnimePage({ malId: '1', slug: 'cowboy-bebop', tab: 'staff' })
    ).toEqual({ kind: 'ok', anime, tab: 'staff' })
  })

  it('keeps the tab when redirecting a stale slug', async () => {
    getAnimeDetails.mockResolvedValue({ value: anime, isStale: false })

    expect(
      await resolveAnimePage({ malId: '1', slug: 'wrong-slug', tab: 'staff' })
    ).toEqual({ kind: 'redirect', location: '/anime/1/cowboy-bebop/staff' })
  })

  it('redirects an explicit overview segment to the bare URL', async () => {
    getAnimeDetails.mockResolvedValue({ value: anime, isStale: false })

    expect(
      await resolveAnimePage({
        malId: '1',
        slug: 'cowboy-bebop',
        tab: 'overview',
      })
    ).toEqual({ kind: 'redirect', location: '/anime/1/cowboy-bebop' })
  })

  it('returns degraded on InfraError and not-found on domain errors', async () => {
    getAnimeDetails.mockRejectedValueOnce(
      new InfraError(ErrorCodes.DB_ERROR, 'down')
    )
    expect(
      await resolveAnimePage({ malId: '1', slug: 'cowboy-bebop' })
    ).toEqual({ kind: 'degraded' })

    getAnimeDetails.mockRejectedValueOnce(
      new DomainError(ErrorCodes.ANIME_NOT_FOUND, 'missing')
    )
    expect(
      await resolveAnimePage({ malId: '1', slug: 'cowboy-bebop' })
    ).toEqual({ kind: 'not-found' })
  })
})

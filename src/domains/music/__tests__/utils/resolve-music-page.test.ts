/**
 * Tests for {@link resolveMusicPage}: id parsing, canonical-slug redirect and
 * the not-found / degraded outcomes of the song page route.
 *
 * @module domains/music/__tests__/utils/resolve-music-page
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { musicNotFound } from '@music/errors'
import { dbError } from '@shared/errors/db-errors'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const { getMusicPage } = vi.hoisted(() => ({ getMusicPage: vi.fn() }))
vi.mock('@music/services/music-page', () => ({
  musicPageService: { getMusicPage },
}))

const { resolveMusicPage } = await import('@music/utils/resolve-music-page')

const page = { id: 7, slug: 'tank', href: '/music/7/tank' }

beforeEach(() => {
  vi.resetAllMocks()
  getMusicPage.mockResolvedValue({ value: page, isStale: false })
})

describe('resolveMusicPage', () => {
  it('serves the page when the slug is canonical', async () => {
    expect(
      await resolveMusicPage({ id: '7', slug: 'tank', viewerId: 'u1' })
    ).toEqual({ kind: 'ok', page, isStale: false })
    expect(getMusicPage).toHaveBeenCalledWith(7, 'u1')
  })

  it('redirects a stale or missing slug to the canonical URL', async () => {
    expect(
      await resolveMusicPage({ id: '7', slug: 'old', viewerId: null })
    ).toEqual({ kind: 'redirect', location: '/music/7/tank' })
    expect(
      await resolveMusicPage({ id: '7', slug: undefined, viewerId: null })
    ).toEqual({ kind: 'redirect', location: '/music/7/tank' })
  })

  it('is not found for a malformed or out-of-range id, without reading', async () => {
    for (const id of [undefined, 'abc', '0', '-3', '1.5', '99999999999']) {
      expect(await resolveMusicPage({ id, slug: 'x', viewerId: null })).toEqual(
        {
          kind: 'not-found',
        }
      )
    }
    expect(getMusicPage).not.toHaveBeenCalled()
  })

  it('is not found when the song does not exist', async () => {
    getMusicPage.mockRejectedValue(musicNotFound(7))
    expect(
      await resolveMusicPage({ id: '7', slug: 'tank', viewerId: null })
    ).toEqual({ kind: 'not-found' })
  })

  it('is degraded when the infrastructure fails', async () => {
    getMusicPage.mockRejectedValue(dbError('[X]', {}, new Error('down')))
    expect(
      await resolveMusicPage({ id: '7', slug: 'tank', viewerId: null })
    ).toEqual({ kind: 'degraded' })
  })
})

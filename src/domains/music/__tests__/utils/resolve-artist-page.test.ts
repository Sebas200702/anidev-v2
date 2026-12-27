/**
 * Artist page resolver: the bare id redirects to the canonical slug URL.
 *
 * @module domains/music/__tests__/utils/resolve-artist-page
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ getDetail: vi.fn() }))
vi.mock('@music/services/artist-detail', () => ({
  artistDetailService: { getDetail: m.getDetail },
}))

const { resolveArtistPage } = await import('@music/utils/resolve-artist-page')

beforeEach(() => {
  m.getDetail.mockReset()
  m.getDetail.mockResolvedValue({ value: { id: 4, name: 'Nana Mizuki' } })
})

describe('resolveArtistPage', () => {
  it('redirects a merged artist to the same tab of the kept one', async () => {
    // Same name, so the slug alone would not tell them apart.
    expect(
      await resolveArtistPage({ id: '99', slug: 'nana-mizuki', tab: 'songs' })
    ).toEqual({
      kind: 'redirect',
      location: '/artist/4/nana-mizuki/songs',
    })
  })

  it('redirects the bare id to the canonical slug URL', async () => {
    expect(await resolveArtistPage({ id: '4' })).toEqual({
      kind: 'redirect',
      location: '/artist/4/nana-mizuki',
    })
  })

  it('renders at the canonical slug', async () => {
    expect(
      await resolveArtistPage({ id: '4', slug: 'nana-mizuki' })
    ).toMatchObject({ kind: 'ok', slug: 'nana-mizuki' })
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError, InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

const m = vi.hoisted(() => ({
  character: vi.fn(),
  person: vi.fn(),
  artist: vi.fn(),
  anime: vi.fn(),
  studio: vi.fn(),
  magazine: vi.fn(),
}))
vi.mock('@people/utils/resolve-people-page', () => ({
  resolveCharacterPage: m.character,
  resolvePersonPage: m.person,
}))
vi.mock('@music/utils/resolve-artist-page', () => ({
  resolveArtistPage: m.artist,
}))
vi.mock('@anime/utils/resolve-anime-page', () => ({
  resolveAnimePage: m.anime,
}))
vi.mock('@producer/utils/studio-page', () => ({
  STUDIO_PAGE_SECTION: 'studio',
  STUDIO_PAGE_TABS: ['overview', 'anime'],
  loadStudioPage: m.studio,
}))
vi.mock('@producer/utils/magazine-page', () => ({
  MAGAZINE_PAGE_SECTION: 'magazine',
  MAGAZINE_PAGE_TABS: ['overview', 'series'],
  loadMagazinePage: m.magazine,
}))

import { resolveLegacyEntity } from '@seo/utils/resolve-legacy-entity'

const notFound = () => new DomainError(ErrorCodes.PRODUCER_NOT_FOUND, 'nope')

beforeEach(() => {
  vi.clearAllMocks()
  m.studio.mockRejectedValue(notFound())
  m.magazine.mockRejectedValue(notFound())
})

describe('resolveLegacyEntity', () => {
  it('maps characters to the character page', async () => {
    m.character.mockResolvedValue({
      kind: 'redirect',
      location: '/character/240639/kobato',
    })
    expect(
      await resolveLegacyEntity({ kind: 'characters', id: '240639' })
    ).toEqual({ kind: 'redirect', location: '/character/240639/kobato' })
    expect(m.character).toHaveBeenCalledWith({ malId: '240639' })
  })

  it('ignores a trailing slug or tab', async () => {
    m.person.mockResolvedValue({
      kind: 'redirect',
      location: '/staff/55585/mamoru-miyano',
    })
    await resolveLegacyEntity({ kind: 'people', id: '55585' })
    expect(m.person).toHaveBeenCalledWith({ malId: '55585' })
  })

  it('maps artists to the artist page', async () => {
    m.artist.mockResolvedValue({ kind: 'redirect', location: '/artist/3/lisa' })
    expect(await resolveLegacyEntity({ kind: 'artists', id: '3' })).toEqual({
      kind: 'redirect',
      location: '/artist/3/lisa',
    })
    expect(m.artist).toHaveBeenCalledWith({ id: '3' })
  })

  it('maps studios and magazines to their canonical page', async () => {
    m.studio.mockResolvedValue({ data: {}, slug: 'kyoto-animation' })
    m.magazine.mockResolvedValue({ data: {}, slug: 'shonen-jump' })
    expect(await resolveLegacyEntity({ kind: 'studios', id: '2' })).toEqual({
      kind: 'redirect',
      location: '/studio/2/kyoto-animation',
    })
    expect(await resolveLegacyEntity({ kind: 'magazines', id: '8' })).toEqual({
      kind: 'redirect',
      location: '/magazine/8/shonen-jump',
    })
  })

  it('sends a producer to the studio when it has anime', async () => {
    m.studio.mockResolvedValue({ data: {}, slug: 'madhouse' })
    m.magazine.mockResolvedValue({ data: {}, slug: 'madhouse-mag' })
    expect(await resolveLegacyEntity({ kind: 'producers', id: '11' })).toEqual({
      kind: 'redirect',
      location: '/studio/11/madhouse',
    })
  })

  it('falls back to the magazine when the producer is not a studio', async () => {
    m.magazine.mockResolvedValue({ data: {}, slug: 'shonen-jump' })
    expect(await resolveLegacyEntity({ kind: 'producers', id: '8' })).toEqual({
      kind: 'redirect',
      location: '/magazine/8/shonen-jump',
    })
  })

  it('404s a producer that is neither', async () => {
    expect(await resolveLegacyEntity({ kind: 'producers', id: '9' })).toEqual({
      kind: 'not-found',
    })
  })

  it('degrades a producer when a source failed and none matched', async () => {
    m.studio.mockRejectedValue(new InfraError(ErrorCodes.DB_ERROR, 'db down'))
    expect(await resolveLegacyEntity({ kind: 'producers', id: '9' })).toEqual({
      kind: 'degraded',
    })
  })

  it('sends watch to the first episode of an existing anime', async () => {
    m.anime.mockResolvedValue({ kind: 'redirect', location: '/anime/5/bebop' })
    expect(await resolveLegacyEntity({ kind: 'watch', id: '5' })).toEqual({
      kind: 'redirect',
      location: '/anime/5/episode/1',
    })
  })

  it('404s an unknown anime for watch', async () => {
    m.anime.mockResolvedValue({ kind: 'not-found' })
    expect(await resolveLegacyEntity({ kind: 'watch', id: '5' })).toEqual({
      kind: 'not-found',
    })
  })

  it('404s an invalid id without loading anything', async () => {
    m.character.mockResolvedValue({ kind: 'not-found' })
    expect(await resolveLegacyEntity({ kind: 'studios', id: 'abc' })).toEqual({
      kind: 'not-found',
    })
    expect(m.studio).not.toHaveBeenCalled()
  })

  it('degrades when the canonical resolver degrades', async () => {
    m.artist.mockResolvedValue({ kind: 'degraded' })
    expect(await resolveLegacyEntity({ kind: 'artists', id: '3' })).toEqual({
      kind: 'degraded',
    })
  })
})

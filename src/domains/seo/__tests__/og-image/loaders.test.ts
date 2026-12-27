import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))
const getStudioCard = vi.hoisted(() => vi.fn())
vi.mock('@producer/services/og-studio-card', () => ({
  ogStudioCardService: { getCard: getStudioCard },
}))
const getMagazinePage = vi.hoisted(() => vi.fn())
vi.mock('@producer/services/producer-magazine', () => ({
  producerMagazineService: { getMagazinePage },
}))
const getArtist = vi.hoisted(() => vi.fn())
vi.mock('@music/services/artist-detail', () => ({
  artistDetailService: { getDetail: getArtist },
}))

const { loadStudioSource, loadMagazineSource } = await import(
  '@seo/services/og-image/loaders/producer'
)
const { loadArtistSource } = await import(
  '@seo/services/og-image/loaders/music'
)
const { OgNotFoundError } = await import('@seo/services/og-image')
const { InfraError } = await import('@shared/errors/app-error')
const { ErrorCodes } = await import('@shared/errors/codes')

describe('loadStudioSource', () => {
  it('keeps the facts on one line (year only) and uses the logo', async () => {
    getStudioCard.mockResolvedValue({
      name: 'Pierrot',
      established: 'May 1979',
      logoUrl: '/media/studio/1/logo',
      summary: { anime: 291, avgScore: 6.824 },
    })
    const source = await loadStudioSource(1)
    expect(source.facts).toEqual(['291 anime', 'Avg score 6.82', 'Est. 1979'])
    expect(source.shape).toBe('logo-art')
    expect(source.posterUrl).toBe('/media/studio/1/logo')
    expect(source.kicker).toBe('Studio · Established May 1979')
    expect(source.stat).toEqual({
      label: 'Anime',
      value: '291',
      note: 'Avg score ★ 6.82',
    })
  })

  it('maps a missing studio to OgNotFoundError', async () => {
    getStudioCard.mockRejectedValue(new Error('missing'))
    await expect(loadStudioSource(9)).rejects.toBeInstanceOf(OgNotFoundError)
  })

  it('lets infrastructure failures through', async () => {
    getStudioCard.mockRejectedValue(new InfraError(ErrorCodes.DB_ERROR, 'down'))
    await expect(loadStudioSource(9)).rejects.toBeInstanceOf(InfraError)
  })
})

describe('native names the card fonts cannot draw', () => {
  const magazine = {
    name: 'Shounen Jump (Weekly)',
    nativeName: '週刊少年ジャンプ',
    series: 831,
    segments: [],
    popular: [],
    logoUrl: '/media/magazine/83/logo',
  }
  const artist = {
    name: '96neko',
    nameNative: '96猫',
    birthday: 'Mar 30, 1993',
    info: [{ label: 'Hometown', value: '東京' }],
    themes: 9,
    openings: 3,
    endings: 6,
    anime: 8,
  }

  it('leaves a magazine’s Japanese name out', async () => {
    getMagazinePage.mockResolvedValue({ value: magazine })
    expect((await loadMagazineSource(83)).subtitle).toBe('831 series')
  })

  it('leaves an artist’s Japanese name and hometown out', async () => {
    getArtist.mockResolvedValue({ value: artist })
    expect((await loadArtistSource(1)).subtitle).toBe('Born Mar 30, 1993')
  })

  it('keeps a Latin native name', async () => {
    getArtist.mockResolvedValue({
      value: { ...artist, nameNative: 'Kuroneko', info: [] },
    })
    expect((await loadArtistSource(1)).subtitle).toBe(
      'Kuroneko · Born Mar 30, 1993'
    )
  })
})

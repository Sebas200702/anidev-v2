import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))
const getStudioPage = vi.hoisted(() => vi.fn())
vi.mock('@producer/services/producer-studio', () => ({
  producerStudioService: { getStudioPage },
}))
vi.mock('@producer/services/producer-magazine', () => ({
  producerMagazineService: { getMagazinePage: vi.fn() },
}))

const { loadStudioSource } = await import(
  '@seo/services/og-image/loaders/producer'
)
const { OgNotFoundError } = await import('@seo/services/og-image/loaders')
const { InfraError } = await import('@shared/errors/app-error')
const { ErrorCodes } = await import('@shared/errors/codes')

describe('loadStudioSource', () => {
  it('keeps the facts on one line (year only) and uses the logo', async () => {
    getStudioPage.mockResolvedValue({
      value: {
        name: 'Pierrot',
        established: 'May 1979',
        logoUrl: '/media/studio/1/logo',
        summary: { anime: 291, avgScore: 6.824 },
      },
    })
    const source = await loadStudioSource(1)
    expect(source.facts).toEqual(['291 anime', 'Avg score 6.82', 'Est. 1979'])
    expect(source.shape).toBe('logo')
    expect(source.posterUrl).toBe('/media/studio/1/logo')
    expect(source.kicker).toBe('Studio · Established May 1979')
    expect(source.stat).toEqual({
      label: 'Anime',
      value: '291',
      note: 'Avg score ★ 6.82',
    })
  })

  it('maps a missing studio to OgNotFoundError', async () => {
    getStudioPage.mockRejectedValue(new Error('missing'))
    await expect(loadStudioSource(9)).rejects.toBeInstanceOf(OgNotFoundError)
  })

  it('lets infrastructure failures through', async () => {
    getStudioPage.mockRejectedValue(new InfraError(ErrorCodes.DB_ERROR, 'down'))
    await expect(loadStudioSource(9)).rejects.toBeInstanceOf(InfraError)
  })
})

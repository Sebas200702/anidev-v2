/**
 * Tests for `GET /api/search/preview`.
 *
 * @module pages/api/search/__tests__/search-preview-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/domain-error'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

const { getPreview } = vi.hoisted(() => ({ getPreview: vi.fn() }))
vi.mock('@search/services/search-preview', () => ({
  searchPreviewService: { getPreview },
}))

const { GET } = await import('@/pages/api/search/preview')

const call = (qs: string) =>
  GET({
    request: new Request(`http://localhost/api/search/preview${qs}`),
    params: {},
    locals: {},
  } as never)

const magazine = {
  type: 'magazines',
  works: 265,
  publishing: 19,
  finished: 244,
  hiatus: 2,
  firstYear: 1976,
  topManga: [
    { malId: 2921, title: 'Maid-sama!', imageUrl: '/media/manga/2921/cover' },
  ],
}

describe('GET /api/search/preview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns the preview of one record', async () => {
    getPreview.mockResolvedValue({ value: magazine, isStale: false })

    const response = await call('?type=magazines&id=11')

    expect(response.status).toBe(200)
    expect(getPreview).toHaveBeenCalledWith({ type: 'magazines', id: 11 })
    const body = await response.json()
    expect(body.data).toEqual(magazine)
    expect(body.meta).toMatchObject({ stale: false })
  })

  it.each(['?type=anime', '?type=books&id=1', '?type=anime&id=0'])(
    'rejects %s with 400',
    async (qs) => {
      const response = await call(qs)

      expect(response.status).toBe(400)
      expect(getPreview).not.toHaveBeenCalled()
    }
  )

  it('answers 404 for a missing record', async () => {
    getPreview.mockRejectedValue(
      new DomainError('ANIME_NOT_FOUND', 'Preview not found')
    )

    const response = await call('?type=anime&id=1')

    expect(response.status).toBe(404)
  })
})

/**
 * Route tests for the anime detail endpoints under `/api/anime/[malId]`.
 *
 * @module pages/api/anime/__tests__/anime-detail-routes
 * @remarks
 * Drives the real request-validation + error-handling wrappers with mocked services. The real response
 * schemas validate realistic fixtures, so these cover wiring: param coercion → service call →
 * success envelope, plus the 400 for a non-numeric `malId`. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  animeCharacterFixture,
  animeDetailsFixture,
  animeFullFixture,
  animeStaffFixture,
} from '@anime/__tests__/fixtures/anime-response-fixtures'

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

const { getFull, getDetails, getChars, getStaff } = vi.hoisted(() => ({
  getFull: vi.fn(),
  getDetails: vi.fn(),
  getChars: vi.fn(),
  getStaff: vi.fn(),
}))

vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: getFull },
}))
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails: getDetails },
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: { getAnimeCharacters: getChars },
}))
vi.mock('@anime/services/anime-staff', () => ({
  animeStaffService: { getAnimeStaff: getStaff },
}))

const { GET: getFullRoute } = await import('../[malId]/full')
const { GET: getIndexRoute } = await import('../[malId]/index')
const { GET: getCharsRoute } = await import('../[malId]/characters')
const { GET: getStaffRoute } = await import('../[malId]/staff')

type RouteFn = (ctx: unknown) => Promise<Response>

const call = (route: unknown, malId: string) =>
  (route as RouteFn)({
    request: new Request(`http://localhost:4321/api/anime/${malId}`),
    params: { malId },
  })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/anime/[malId]/full', () => {
  it('returns a 200 envelope with the stale flag', async () => {
    getFull.mockResolvedValue({ value: animeFullFixture, isStale: true })

    const res = await call(getFullRoute, '5114')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual(animeFullFixture)
    expect(body.meta.stale).toBe(true)
    expect(getFull).toHaveBeenCalledWith(5114)
  })

  it('rejects a non-numeric malId with 400', async () => {
    const res = await call(getFullRoute, 'abc')
    expect(res.status).toBe(400)
    expect(getFull).not.toHaveBeenCalled()
  })
})

describe('GET /api/anime/[malId]', () => {
  it('returns the detail envelope', async () => {
    getDetails.mockResolvedValue({ value: animeDetailsFixture, isStale: false })

    const res = await call(getIndexRoute, '5114')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual(animeDetailsFixture)
    expect(getDetails).toHaveBeenCalledWith(5114)
  })
})

describe('GET /api/anime/[malId]/characters', () => {
  it('returns the character list envelope', async () => {
    getChars.mockResolvedValue({
      value: [animeCharacterFixture],
      isStale: false,
    })

    const res = await call(getCharsRoute, '5114')
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual([animeCharacterFixture])
    expect(getChars).toHaveBeenCalledWith(5114)
  })
})

describe('GET /api/anime/[malId]/staff', () => {
  it('returns the staff list envelope', async () => {
    getStaff.mockResolvedValue({
      value: [animeStaffFixture],
      isStale: false,
    })

    const res = await call(getStaffRoute, '5114')

    expect(res.status).toBe(200)
    expect((await res.json()).data).toEqual([animeStaffFixture])
    expect(getStaff).toHaveBeenCalledWith(5114)
  })
})

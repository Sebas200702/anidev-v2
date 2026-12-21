/**
 * Route tests for `/api/user/playlists/for-you` (list, detail, save).
 *
 * @module pages/api/user/__tests__/for-you-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const m = vi.hoisted(() => ({
  list: vi.fn(),
  getMix: vi.fn(),
  saveMix: vi.fn(),
}))
vi.mock('@user/services', () => ({ forYouService: m }))

const { GET } = await import('@/pages/api/user/playlists/for-you')
const { GET: GET_MIX } = await import(
  '@/pages/api/user/playlists/for-you/[mixKey]'
)
const { POST: SAVE } = await import(
  '@/pages/api/user/playlists/for-you/[mixKey]/save'
)
const call = createUserRouteCaller('/api/user/playlists/for-you')
const withKey = (route: unknown, options = {}) =>
  (route as (ctx: unknown) => Promise<Response>)({
    request: new Request('http://localhost:4321/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: (options as { body?: unknown }).body
        ? JSON.stringify((options as { body: unknown }).body)
        : undefined,
    }),
    params: { mixKey: 'on-repeat' },
    locals: (options as { locals?: unknown }).locals ?? { user: { id: 'u1' } },
  })
const missing = () =>
  new DomainError(ErrorCodes.PLAYLIST_NOT_FOUND, 'Mix not found', {})

beforeEach(() => vi.clearAllMocks())

describe('GET /api/user/playlists/for-you', () => {
  it('answers 401 without a session', async () => {
    const res = await call(GET, { locals: {} })
    expect(res.status).toBe(401)
    expect(m.list).not.toHaveBeenCalled()
  })

  it('returns { mixes } for the signed-in user, uncached', async () => {
    m.list.mockResolvedValue({ mixes: [] })
    const res = await call(GET)
    expect(res.status).toBe(200)
    expect(m.list).toHaveBeenCalledWith('u1')
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    const body = await res.json()
    expect(body.data).toEqual({ mixes: [] })
    expect(body.meta.count).toBe(0)
  })
})

describe('GET /api/user/playlists/for-you/:mixKey', () => {
  it('answers 401 without a session', async () => {
    expect((await withKey(GET_MIX, { locals: {} })).status).toBe(401)
  })

  it('returns { mix, tracks } uncached', async () => {
    const mix = { key: 'on-repeat', kind: 'on-repeat', trackCount: 0 }
    m.getMix.mockResolvedValue({ mix, tracks: [] })
    const res = await withKey(GET_MIX)
    expect(res.status).toBe(200)
    expect(m.getMix).toHaveBeenCalledWith('u1', 'on-repeat')
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect((await res.json()).data).toEqual({ mix, tracks: [] })
  })

  it('answers 404 for an unknown key', async () => {
    m.getMix.mockRejectedValue(missing())
    expect((await withKey(GET_MIX)).status).toBe(404)
  })
})

describe('POST /api/user/playlists/for-you/:mixKey/save', () => {
  const playlist = {
    id: 5,
    name: 'On Repeat',
    description: null,
    visibility: 'private',
    ownerKind: 'user',
    trackCount: 6,
    sourcePlaylistId: null,
    likeCount: 0,
    publishedAt: null,
    createdAt: '2026-12-11T00:00:00.000Z',
    updatedAt: '2026-12-11T00:00:00.000Z',
  }

  it('answers 401 without a session', async () => {
    expect((await withKey(SAVE, { locals: {} })).status).toBe(401)
    expect(m.saveMix).not.toHaveBeenCalled()
  })

  it('answers 201 with the new playlist and no name by default', async () => {
    m.saveMix.mockResolvedValue(playlist)
    const res = await withKey(SAVE)
    expect(res.status).toBe(201)
    expect(m.saveMix).toHaveBeenCalledWith('u1', 'on-repeat', undefined)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  })

  it('passes a custom name', async () => {
    m.saveMix.mockResolvedValue(playlist)
    await withKey(SAVE, { body: { name: 'Loop' } })
    expect(m.saveMix).toHaveBeenCalledWith('u1', 'on-repeat', 'Loop')
  })

  it('answers 404 for an unknown key and 409 at the cap', async () => {
    m.saveMix.mockRejectedValueOnce(missing())
    expect((await withKey(SAVE)).status).toBe(404)
    m.saveMix.mockRejectedValueOnce(
      new DomainError(ErrorCodes.PLAYLIST_LIMIT_EXCEEDED, 'cap', {})
    )
    expect((await withKey(SAVE)).status).toBe(409)
  })
})

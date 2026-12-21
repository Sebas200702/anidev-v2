/**
 * Route test for `GET /api/user/queue/similar`.
 *
 * @module pages/api/user/queue/__tests__/similar
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
const m = vi.hoisted(() => ({
  forAnime: vi.fn(),
  forManga: vi.fn(),
  forMusic: vi.fn(),
}))
vi.mock('@user/services/queue-similar', () => ({ queueSimilarService: m }))

const { GET } = await import('@/pages/api/user/queue/similar')
const call = (query: string, locals: unknown = {}) =>
  (GET as unknown as (ctx: unknown) => Promise<Response>)({
    request: new Request(
      `http://localhost:4321/api/user/queue/similar${query}`
    ),
    params: {},
    locals,
  })

beforeEach(() => vi.clearAllMocks())

describe('GET /api/user/queue/similar', () => {
  it('answers songs for a song, to a visitor too', async () => {
    m.forMusic.mockResolvedValue([{ musicId: 7, title: 'Gurenge' }])
    const response = await call('?kind=music&id=3')
    expect(response.status).toBe(200)
    expect(m.forMusic).toHaveBeenCalledWith(3)
    const body = await response.json()
    expect(body.data).toEqual({
      kind: 'music',
      items: [{ musicId: 7, title: 'Gurenge' }],
    })
  })

  it('answers anime for an anime', async () => {
    m.forAnime.mockResolvedValue([{ malId: 9, title: 'Naruto' }])
    const body = await (await call('?kind=anime&id=21')).json()
    expect(m.forAnime).toHaveBeenCalledWith(21)
    expect(body.data.items).toEqual([{ malId: 9, title: 'Naruto' }])
  })

  it('answers manga for a manga, chapter-ready', async () => {
    m.forManga.mockResolvedValue([{ malId: 11, title: 'Vagabond' }])
    const body = await (await call('?kind=manga&id=2')).json()
    expect(m.forManga).toHaveBeenCalledWith(2)
    expect(body.data).toEqual({
      kind: 'manga',
      items: [{ malId: 11, title: 'Vagabond' }],
    })
  })

  it('refuses a kind or an id it does not know', async () => {
    expect((await call('?kind=trailer&id=1')).status).toBe(400)
    expect((await call('?kind=music&id=abc')).status).toBe(400)
    expect(m.forMusic).not.toHaveBeenCalled()
  })

  it('is never cached', async () => {
    m.forMusic.mockResolvedValue([])
    const response = await call('?kind=music&id=3')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })
})

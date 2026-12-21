/**
 * Route tests for `/api/user/queue` (GET, PUT): the queue of the account.
 *
 * @module pages/api/user/__tests__/queue-route
 * @remarks
 * Real validation, auth gate and error handling; only the service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { get, put } = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }))
vi.mock('@user/services/user-queue', () => ({
  userQueueService: { get, put },
}))

const { GET, PUT } = await import('@/pages/api/user/queue/index')
const call = createUserRouteCaller('/api/user/queue')

const snapshot = (extra: Record<string, unknown> = {}) => ({
  version: 1,
  position: 12,
  queue: {
    items: { a: { uid: 'a', kind: 'music', payload: { musicId: 1 } } },
    order: ['a'],
    playOrder: ['a'],
    history: [],
    cursor: 0,
    repeat: 'off',
    shuffle: { enabled: false, seed: 1 },
  },
  ...extra,
})
const signedOut = { locals: {} }

beforeEach(() => vi.clearAllMocks())

describe('GET /api/user/queue', () => {
  it('needs a session', async () => {
    expect((await call(GET, signedOut)).status).toBe(401)
    expect(get).not.toHaveBeenCalled()
  })

  it('reads the queue of the signed-in user only, never cached', async () => {
    get.mockResolvedValue({ snapshot: snapshot(), updatedAt: '2026-01-01' })
    const response = await call(GET)
    expect(response.status).toBe(200)
    expect(get).toHaveBeenCalledWith('u1')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect((await response.json()).data.snapshot.position).toBe(12)
  })

  it('answers an empty queue when nothing was saved', async () => {
    get.mockResolvedValue({ snapshot: null, updatedAt: null })
    expect((await (await call(GET)).json()).data.snapshot).toBeNull()
  })
})

describe('PUT /api/user/queue', () => {
  it('needs a session', async () => {
    const response = await call(PUT, {
      ...signedOut,
      method: 'PUT',
      body: { snapshot: snapshot() },
    })
    expect(response.status).toBe(401)
    expect(put).not.toHaveBeenCalled()
  })

  it('saves under the session user, whatever the body says', async () => {
    put.mockResolvedValue({ updatedAt: '2026-01-01' })
    const response = await call(PUT, {
      method: 'PUT',
      body: { snapshot: snapshot() },
    })
    expect(response.status).toBe(200)
    expect(put).toHaveBeenCalledWith('u1', snapshot())
    const other = await call(PUT, {
      method: 'PUT',
      body: { userId: 'u2', snapshot: snapshot() },
    })
    expect(other.status).toBe(400)
    expect(put).toHaveBeenCalledTimes(1)
  })

  it('refuses a snapshot that is not a queue', async () => {
    for (const body of [
      { snapshot: { version: 1 } },
      { snapshot: snapshot({ position: 'soon' }) },
      { snapshot: 'x' },
      {},
    ]) {
      expect((await call(PUT, { method: 'PUT', body })).status).toBe(400)
    }
    expect(put).not.toHaveBeenCalled()
  })

  it('refuses a queue that is too big', async () => {
    const many = Array.from({ length: 501 }, (_, i) => `i${i}`)
    const big = snapshot()
    big.queue.order = many
    big.queue.playOrder = many
    const response = await call(PUT, { method: 'PUT', body: { snapshot: big } })
    expect(response.status).toBe(400)
    const heavy = snapshot()
    heavy.queue.items = {
      a: { uid: 'a', blob: 'x'.repeat(300_000) },
    } as never
    const tooLarge = await call(PUT, {
      method: 'PUT',
      body: { snapshot: heavy },
    })
    expect(tooLarge.status).toBe(400)
    expect(put).not.toHaveBeenCalled()
  })
})

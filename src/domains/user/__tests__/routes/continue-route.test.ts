/**
 * `PUT /api/user/continue` (undo of a removal) and the removal date `DELETE`
 * answers. `GET` and the rest of `DELETE` are covered next to the route.
 *
 * @module domains/user/__tests__/routes/continue-route
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from '@/pages/api/user/__tests__/route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { dismiss, restore } = vi.hoisted(() => ({
  dismiss: vi.fn(),
  restore: vi.fn(),
}))
vi.mock('@user/services/continue', () => ({
  continueService: { dismiss, restore },
}))

const { DELETE, PUT } = await import('@/pages/api/user/continue')
const AT = '2026-11-01T00:00:00.000Z'
const caller = (query: string) =>
  createUserRouteCaller(`/api/user/continue?${query}`)

beforeEach(() => vi.clearAllMocks())

describe('DELETE /api/user/continue', () => {
  it('answers the removal date it replaced, never cached', async () => {
    dismiss.mockResolvedValue(AT)
    const response = await caller('kind=anime&id=1')(DELETE)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect((await response.json()).data).toEqual({
      removed: true,
      previousAt: AT,
    })
  })
})

describe('PUT /api/user/continue', () => {
  it('needs a session', async () => {
    const response = await caller('kind=anime&id=1')(PUT, { locals: {} })
    expect(response.status).toBe(401)
    expect(restore).not.toHaveBeenCalled()
  })

  it('undoes a removal for the session user, never cached', async () => {
    const response = await caller('kind=manga&id=13')(PUT)
    expect(response.status).toBe(200)
    expect(restore).toHaveBeenCalledWith('u1', 'manga', 13, undefined)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect((await response.json()).data).toEqual({ restored: true })
  })

  it('passes the previous removal date through', async () => {
    await caller(`kind=anime&id=1&at=${AT}`)(PUT)
    expect(restore).toHaveBeenCalledWith('u1', 'anime', 1, AT)
  })

  it.each([
    'kind=music&id=1',
    'kind=anime&id=0',
    'kind=anime&id=1&at=yesterday',
  ])('rejects %s', async (query) => {
    expect((await caller(query)(PUT)).status).toBe(400)
    expect(restore).not.toHaveBeenCalled()
  })

  it('maps a service failure to its error response', async () => {
    restore.mockRejectedValue(new Error('boom'))
    expect((await caller('kind=anime&id=1')(PUT)).status).toBe(500)
  })
})

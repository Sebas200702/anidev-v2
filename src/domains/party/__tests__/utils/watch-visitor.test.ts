/**
 * @module domains/party/__tests__/utils/watch-visitor.test
 */
import { watchVisitor } from '@party/utils/watch-visitor'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  readCachedShell: vi.fn(),
  loadClientShell: vi.fn(),
  hasConfirmedAnonymous: vi.fn(),
}))
vi.mock('@utils/client-session/storage', () => ({
  hasConfirmedAnonymous: m.hasConfirmedAnonymous,
}))
vi.mock('@utils/client-session', async () => ({
  ...(await vi.importActual('@utils/client-session/real-user')),
  readCachedShell: m.readCachedShell,
  loadClientShell: m.loadClientShell,
}))

const member = { user: { id: 'u1', isAnonymous: false } }
const anonymous = { user: { id: 'a1', isAnonymous: true } }

const watch = async () => {
  const apply = vi.fn()
  watchVisitor(apply)
  await new Promise((resolve) => setTimeout(resolve, 0))
  return apply.mock.calls.map(([isGuest]) => isGuest)
}

beforeEach(() => {
  vi.resetAllMocks()
  m.readCachedShell.mockReturnValue(null)
  m.loadClientShell.mockResolvedValue(null)
  m.hasConfirmedAnonymous.mockReturnValue(false)
})

describe('watchVisitor', () => {
  it('answers from the cached shell before the lookup ends', () => {
    m.readCachedShell.mockReturnValue(member)
    m.loadClientShell.mockReturnValue(new Promise(() => {}))
    const apply = vi.fn()
    watchVisitor(apply)
    expect(apply.mock.calls).toEqual([[false]])
  })

  it('treats a visitor with no session as a guest', async () => {
    m.hasConfirmedAnonymous.mockReturnValue(true)
    expect(await watch()).toEqual([true])
  })

  it('treats an anonymous account as a guest', async () => {
    m.loadClientShell.mockResolvedValue(anonymous)
    expect(await watch()).toEqual([true])
  })

  it('lets the lookup correct a stale cache', async () => {
    m.readCachedShell.mockReturnValue(anonymous)
    m.loadClientShell.mockResolvedValue(member)
    expect(await watch()).toEqual([true, false])
  })

  it('says nothing while the session is unknown', async () => {
    expect(await watch()).toEqual([])
    m.loadClientShell.mockRejectedValue(new Error('offline'))
    expect(await watch()).toEqual([])
  })
})

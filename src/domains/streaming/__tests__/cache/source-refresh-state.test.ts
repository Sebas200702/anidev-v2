/**
 * Unit tests for the shared source refresh state (pending flag + cooldown).
 *
 * @module domains/streaming/__tests__/cache/source-refresh-state
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { set, get, del } = vi.hoisted(() => ({
  set: vi.fn(),
  get: vi.fn(),
  del: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({ redis: { set, get, del } }))

const store = await import('@streaming/cache/source-refresh-state')

beforeEach(() => {
  vi.clearAllMocks()
})

describe('markPlaybackPending', () => {
  it('SETs src-pending:<episode> with a 30s TTL', async () => {
    set.mockResolvedValue('OK')
    await store.markPlaybackPending(9)
    expect(set).toHaveBeenCalledWith('src-pending:9', '1', 'EX', 30)
  })

  it('never throws when Dragonfly fails', async () => {
    set.mockRejectedValue(new Error('down'))
    await expect(store.markPlaybackPending(9)).resolves.toBeUndefined()
  })
})

describe('clearPlaybackPending', () => {
  it('DELs src-pending:<episode>', async () => {
    del.mockResolvedValue(1)
    await store.clearPlaybackPending(9)
    expect(del).toHaveBeenCalledWith('src-pending:9')
  })

  it('never throws when Dragonfly fails', async () => {
    del.mockRejectedValue(new Error('down'))
    await expect(store.clearPlaybackPending(9)).resolves.toBeUndefined()
  })
})

describe('isPlaybackPending', () => {
  it('is true when the key exists', async () => {
    get.mockResolvedValue('1')
    await expect(store.isPlaybackPending(9)).resolves.toBe(true)
    expect(get).toHaveBeenCalledWith('src-pending:9')
  })

  it('is false when the key is missing', async () => {
    get.mockResolvedValue(null)
    await expect(store.isPlaybackPending(9)).resolves.toBe(false)
  })

  it('fails open to false on a Dragonfly error', async () => {
    get.mockRejectedValue(new Error('down'))
    await expect(store.isPlaybackPending(9)).resolves.toBe(false)
  })
})

describe('claimRefreshCooldown', () => {
  it('SETs src-refresh-cd:<episode> NX with a 300s TTL', async () => {
    set.mockResolvedValue('OK')
    await expect(store.claimRefreshCooldown(9)).resolves.toBe(true)
    expect(set).toHaveBeenCalledWith('src-refresh-cd:9', '1', 'EX', 300, 'NX')
  })

  it('returns false when the key already exists', async () => {
    set.mockResolvedValue(null)
    await expect(store.claimRefreshCooldown(9)).resolves.toBe(false)
  })

  it('fails open to true on a Dragonfly error', async () => {
    set.mockRejectedValue(new Error('down'))
    await expect(store.claimRefreshCooldown(9)).resolves.toBe(true)
  })
})

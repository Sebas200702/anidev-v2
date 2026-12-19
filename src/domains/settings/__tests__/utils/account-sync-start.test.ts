// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  startAccountSync,
  syncAccountNow,
  takeSnapshot,
} from '@settings/utils/account-sync'
import {
  APPEARANCE_KEY,
  SETTINGS_KEYS,
  SYNC_MODE_KEY,
  SYNCED_KEY,
} from '@settings/constants'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

let storage: Storage
const fetchMock = vi.fn()
const flush = () => vi.advanceTimersByTimeAsync(0)
const account = (hasLook = false) => {
  document.head.innerHTML = `<script type="application/json" id="account-settings">${JSON.stringify({ userId: 'u1', hasLook, settings: null })}</script>`
}
const bodies = () =>
  fetchMock.mock.calls.map(([, init]) => (init as RequestInit).body)

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  storage = installMemoryStorage()
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockResolvedValue({ ok: true })
  account()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.head.innerHTML = ''
})

describe('takeSnapshot', () => {
  it('lists only the groups that are stored', () => {
    storage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    expect(JSON.parse(takeSnapshot())).toEqual({ site: { a: 1 } })
  })

  it('is empty without stored groups', () => {
    expect(takeSnapshot()).toBe('{}')
  })
})

describe('syncAccountNow', () => {
  it('sends the snapshot and remembers it when accepted', async () => {
    storage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    syncAccountNow()
    await flush()
    expect(bodies()).toContain('{"settings":{"site":{"a":1}}}')
    expect(storage.getItem(SYNCED_KEY)).toBe('{"site":{"a":1}}')
  })

  it('does not remember a snapshot the server refused', async () => {
    fetchMock.mockResolvedValue({ ok: false })
    storage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    syncAccountNow()
    await flush()
    expect(storage.getItem(SYNCED_KEY)).toBeNull()
  })

  it('sends nothing when the account already has it', async () => {
    storage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    storage.setItem(SYNCED_KEY, '{"site":{"a":1}}')
    syncAccountNow()
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends nothing for a device that keeps its own settings', async () => {
    storage.setItem(SYNC_MODE_KEY, 'off')
    storage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    syncAccountNow()
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends nothing for a visitor', async () => {
    document.head.innerHTML = ''
    storage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    storage.setItem(APPEARANCE_KEY, '{"mode":"dark"}')
    syncAccountNow()
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not overwrite the look of an account that has one', async () => {
    account(true)
    storage.setItem(APPEARANCE_KEY, '{"mode":"dark"}')
    syncAccountNow()
    await flush()
    expect(bodies()).not.toContain('{"appearance":{"mode":"dark"}}')
  })

  it('survives a failing network', async () => {
    fetchMock.mockRejectedValue(new Error('offline'))
    storage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    expect(() => syncAccountNow()).not.toThrow()
    await flush()
  })
})

describe('startAccountSync', () => {
  it('sends a change of a settings key after the delay', async () => {
    startAccountSync()
    await flush()
    fetchMock.mockClear()
    storage.setItem(SETTINGS_KEYS.player, '{"v":1}')
    window.dispatchEvent(
      new StorageEvent('storage', { key: SETTINGS_KEYS.player })
    )
    window.dispatchEvent(
      new StorageEvent('storage', { key: SETTINGS_KEYS.player })
    )
    expect(fetchMock).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1500)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('ignores the storage events of other keys', async () => {
    startAccountSync()
    await flush()
    fetchMock.mockClear()
    window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }))
    await vi.advanceTimersByTimeAsync(2000)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends when the page is hidden', async () => {
    startAccountSync()
    await flush()
    fetchMock.mockClear()
    storage.setItem(SETTINGS_KEYS.site, '{"b":2}')
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(bodies()).toContain('{"settings":{"site":{"b":2}}}')
  })
})

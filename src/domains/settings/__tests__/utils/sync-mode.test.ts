// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'
import { SYNC_MODE_KEY } from '@settings/constants'
import { isAccountSyncOn } from '@settings/utils/sync-mode'

beforeEach(() => {
  installEnumerableStorage()
})
afterEach(() => vi.unstubAllGlobals())

describe('isAccountSyncOn', () => {
  it('is on when the flag was never set (default after signing in)', () => {
    expect(isAccountSyncOn()).toBe(true)
  })

  it('keeps an explicit off', () => {
    localStorage.setItem(SYNC_MODE_KEY, 'off')
    expect(isAccountSyncOn()).toBe(false)
  })

  it('stays on for any other stored value', () => {
    localStorage.setItem(SYNC_MODE_KEY, 'on')
    expect(isAccountSyncOn()).toBe(true)
  })

  it('counts unreadable storage as on', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
    })
    expect(isAccountSyncOn()).toBe(true)
  })
})

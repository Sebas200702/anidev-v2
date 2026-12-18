// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/utils/account-sync
 */
import { syncAccountNow } from '@settings/utils/account-sync'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  })
  document.head.innerHTML = `<script type="application/json" id="account-settings">${JSON.stringify({ userId: 'u1', hasLook: false, settings: null })}</script>`
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('syncAccountNow', () => {
  it('sends the pending settings and the look without recursing', async () => {
    store.set('anidev:appearance', '{"mode":"dark"}')
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)

    expect(() => syncAccountNow()).not.toThrow()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(fetchMock).toHaveBeenCalled()
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/user/u1/preferences')
  })
})

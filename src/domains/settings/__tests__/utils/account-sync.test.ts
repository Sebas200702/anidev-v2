// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/utils/account-sync
 */
import { dismissChangeToasts } from '@settings/utils/change-toast'
import {
  lastToast,
  pressToast,
} from '@settings/__tests__/support/feedback-mocks'
import { syncAccountNow } from '@settings/utils/account-sync'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)
vi.mock('@components/confirm', () => m)

const store = new Map<string, string>()

beforeEach(() => {
  dismissChangeToasts()
  vi.clearAllMocks()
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

describe('syncAccountNow for an anonymous session', () => {
  it('never uploads preferences: they stay on the device', async () => {
    const { clearCachedShell } = await import('@utils/client-session')
    localStorage.setItem(
      'anidev:shell:v1',
      JSON.stringify({
        user: {
          id: 'anon',
          name: 'Guest',
          email: '',
          avatar: null,
          canVerifyEmail: false,
          isAnonymous: true,
        },
        appearance: { themeCss: '', themeMode: 'dark' },
      })
    )
    clearCachedShell()
    localStorage.setItem(
      'anidev:shell:v1',
      JSON.stringify({
        user: {
          id: 'anon',
          name: 'Guest',
          email: '',
          avatar: null,
          canVerifyEmail: false,
          isAnonymous: true,
        },
        appearance: { themeCss: '', themeMode: 'dark' },
      })
    )
    store.set('anidev:appearance', '{"mode":"dark"}')
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    syncAccountNow()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(fetchMock).not.toHaveBeenCalled()
    clearCachedShell()
  })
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

describe('syncAccountNow when the account call fails', () => {
  const run = async () => {
    syncAccountNow()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  it.each([
    ['refuses', () => Promise.resolve({ ok: false })],
    ['is unreachable', () => Promise.reject(new Error('net'))],
  ])('says it once, with Retry, when the server %s', async (_name, reply) => {
    store.set('anidev:settings', '{"a":1}')
    store.set('anidev:appearance', '{"mode":"dark"}')
    const fetchMock = vi.fn(reply)
    vi.stubGlobal('fetch', fetchMock)
    await run()
    expect(new Set(m.toast.mock.calls.map(([input]) => input.id))).toEqual(
      new Set(['settings-sync'])
    )
    expect(lastToast(m)).toMatchObject({
      kind: 'error',
      title: 'Saved on this device only',
      action: { label: 'Retry' },
    })
    expect(store.get('anidev:settings-synced')).toBeUndefined()
    fetchMock.mockImplementation(() => Promise.resolve({ ok: true }))
    await pressToast(m)
    expect(store.get('anidev:settings-synced')).toBe('{"site":{"a":1}}')
  })

  it('stays quiet and keeps the change while there is no profile', async () => {
    store.set('anidev:settings', '{"a":1}')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ code: 'USER_NOT_FOUND' }),
    })
    vi.stubGlobal('fetch', fetchMock)
    await run()
    expect(m.toast).not.toHaveBeenCalled()
    expect(store.get('anidev:settings-synced')).toBeUndefined()
    fetchMock.mockResolvedValue({ ok: true })
    await run()
    expect(store.get('anidev:settings-synced')).toBe('{"site":{"a":1}}')
  })

  it('says so on any other 404', async () => {
    store.set('anidev:settings', '{"a":1}')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({}),
      })
    )
    await run()
    expect(lastToast(m).title).toBe('Saved on this device only')
  })

  it('stays silent for a visitor and with sync off', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false })
    vi.stubGlobal('fetch', fetchMock)
    store.set('anidev:settings', '{"a":1}')
    store.set('anidev:settings-sync', 'off')
    await run()
    document.head.innerHTML = ''
    store.delete('anidev:settings-sync')
    await run()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(m.toast).not.toHaveBeenCalled()
  })
})

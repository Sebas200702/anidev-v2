import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell } from '@utils/client-session'
import { resetEnsureSession } from '@utils/ensure-session'
import { afterEach, beforeEach, vi } from 'vitest'

/** Serialized shell cache of a real (non-guest) signed-in user. */
export const realShell = () =>
  JSON.stringify({
    user: {
      id: 'real-1',
      name: 'A',
      email: 'a@b.c',
      avatar: null,
      canVerifyEmail: false,
    },
    appearance: { themeCss: '', themeMode: 'dark' },
  })

/** Builds a JSON `Response`. */
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

/** Stubs `POST /api/auth/anonymous` (the recovery's session creation). */
export const stubCreation = () => {
  const creation = vi.fn(async () =>
    json({ data: { user: { id: 'anon-2', isAnonymous: true } } })
  )
  vi.stubGlobal('fetch', creation)
  return creation
}

/** Resets the client session state before each test and the stubs after. */
export const resetRecoveryEachTest = () => {
  beforeEach(() => {
    installMemoryStorage()
    clearCachedShell()
    resetEnsureSession()
  })
  afterEach(() => vi.unstubAllGlobals())
}

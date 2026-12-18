// @vitest-environment happy-dom
import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell } from '@utils/client-session'
import { storeAnonymousShell } from '@utils/client-session/storage'
import { resetEnsureSession } from '@utils/ensure-session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  resetGuestUpload,
  uploadGuestProgress,
} from '@player/services/guest-upload'

const realShell = () =>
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

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

/** Stubs `POST /api/auth/anonymous` (the recovery's session creation). */
const stubCreation = () => {
  const creation = vi.fn(async () =>
    json({ data: { user: { id: 'anon-2', isAnonymous: true } } })
  )
  vi.stubGlobal('fetch', creation)
  return creation
}

beforeEach(() => {
  installMemoryStorage()
  clearCachedShell()
  resetEnsureSession()
})
afterEach(() => vi.unstubAllGlobals())

describe('guest upload write recovery', () => {
  const seed = () =>
    localStorage.setItem(
      'anidev:player:progress:guest',
      JSON.stringify({
        '5114:3': { seconds: 120, duration: 1400, updatedAt: 1700000000000 },
      })
    )
  const stubRoutes = (importStatuses: number[]) => {
    const imports = vi.fn(async () => json({}, importStatuses.shift() ?? 200))
    const creation = vi.fn(async () =>
      json({ data: { user: { id: 'anon-2', isAnonymous: true } } })
    )
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/user/import-local' ? imports() : creation()
      )
    )
    return { imports, creation }
  }

  beforeEach(() => resetGuestUpload())

  it('recovers the session once and retries on a 401 with a stale guest shell', async () => {
    seed()
    storeAnonymousShell('anon-stale')
    const { imports, creation } = stubRoutes([401, 200])
    await uploadGuestProgress('anon-2')
    expect(creation).toHaveBeenCalledTimes(1)
    expect(imports).toHaveBeenCalledTimes(2)
  })

  it('does not retry a real user 401', async () => {
    seed()
    localStorage.setItem('anidev:shell:v1', realShell())
    const { imports, creation } = stubRoutes([401])
    await uploadGuestProgress('real-1')
    expect(creation).not.toHaveBeenCalled()
    expect(imports).toHaveBeenCalledTimes(1)
  })
})

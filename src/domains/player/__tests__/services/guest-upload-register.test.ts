// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const uploadGuestProgress = vi.fn(async (_userId: string) => undefined)
vi.mock('@player/services/guest-upload/service', () => ({
  uploadGuestProgress: (userId: string) => uploadGuestProgress(userId),
}))

import { installMemoryStorage } from '@utils/__tests__/memory-storage'
import { clearCachedShell } from '@utils/client-session'

describe('guest upload registration', () => {
  beforeEach(() => {
    installMemoryStorage()
    clearCachedShell()
    uploadGuestProgress.mockClear()
    vi.resetModules()
  })

  it('uploads for the anonymous user once the player registered itself', async () => {
    const { ensureSession: fresh } = await import('@utils/ensure-session')
    await import('@player/services/guest-upload/register')
    const { storeAnonymousShell: store } = await import(
      '@utils/client-session/storage'
    )
    store('anon-7')
    await fresh()
    await vi.waitFor(() =>
      expect(uploadGuestProgress).toHaveBeenCalledWith('anon-7')
    )
  })
})

/**
 * @module domains/settings/__tests__/services/guest-profile-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const mocks = vi.hoisted(() => ({
  getGallery: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@user/services/profile-gallery', () => ({
  profileGalleryService: { getGallery: mocks.getGallery },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: mocks.warn } }))

import { loadGuestProfile } from '@settings/services/guest-profile'

describe('loadGuestProfile', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns a visitor profile without upload rights', async () => {
    mocks.getGallery.mockResolvedValue([])
    const profile = await loadGuestProfile()
    expect(profile.hasProfile).toBe(false)
    expect(profile.canUpload).toBe(false)
    expect(profile.gallery).toEqual([])
  })

  it('falls back to an empty gallery when the service fails', async () => {
    mocks.getGallery.mockRejectedValue(new Error('down'))
    const profile = await loadGuestProfile()
    expect(profile.gallery).toEqual([])
    expect(mocks.warn).toHaveBeenCalled()
  })
})

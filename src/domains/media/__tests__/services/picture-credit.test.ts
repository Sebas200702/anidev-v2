/**
 * @module domains/media/__tests__/services/picture-credit
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const resolveMedia = vi.fn()
const getMediaByStaffId = vi.fn()
const getMediaByArtistId = vi.fn()
vi.mock('@media/services/resolve-media', () => ({ resolveMedia }))
vi.mock('@media/repositories/staff-media', () => ({
  staffMediaRepository: { getMediaByStaffId },
}))
vi.mock('@media/repositories/artist-media', () => ({
  artistMediaRepository: { getMediaByArtistId },
}))

const { findPictureCredit } = await import('@media/services/picture-credit')

const X = 'https://x.com/artist'
const links = [{ href: 'https://example.com/' }, { href: X }]
const STAFF = '/media/staff/1/poster/large'
const commons = { id: 2, src: 'https://upload.wikimedia.org/a.jpg' }
const licensed = { id: 2, license: 'CC BY 4.0', author: 'Jane' }

beforeEach(() => {
  getMediaByStaffId.mockResolvedValue([{ id: 1, license: 'CC0' }, licensed])
  getMediaByArtistId.mockResolvedValue([licensed])
  resolveMedia.mockResolvedValue(commons)
})

describe('findPictureCredit', () => {
  it('credits the row of the picture shown', async () => {
    await expect(findPictureCredit(STAFF, links)).resolves.toMatchObject({
      source: 'commons',
      license: 'CC BY 4.0',
      author: 'Jane',
    })
    expect(getMediaByStaffId).toHaveBeenCalledWith(1)
  })

  it('reads the artist rows for an artist picture', async () => {
    const url = '/media/artist/7/poster/default/1?source=custom'
    await expect(findPictureCredit(url, [])).resolves.toMatchObject({
      author: 'Jane',
    })
    expect(getMediaByArtistId).toHaveBeenCalledWith(7)
  })

  it('credits the X profile of an X picture', async () => {
    resolveMedia.mockResolvedValue({
      id: 2,
      src: 'https://pbs.twimg.com/profile_images/1/a.jpg',
    })
    await expect(findPictureCredit(STAFF, links)).resolves.toEqual({
      source: 'x',
      href: X,
    })
    await expect(findPictureCredit(STAFF, [])).resolves.toBeNull()
  })

  it('credits nothing without a picture, a row or a database', async () => {
    await expect(findPictureCredit(null, links)).resolves.toBeNull()
    resolveMedia.mockResolvedValue({ id: 0, src: '/placeholder.webp' })
    await expect(findPictureCredit(STAFF, links)).resolves.toBeNull()
    resolveMedia.mockRejectedValue(new Error('down'))
    await expect(findPictureCredit(STAFF, links)).resolves.toBeNull()
  })
})

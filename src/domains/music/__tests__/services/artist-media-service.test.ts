/**
 * Artist gallery: own images plus those of the linked staff person.
 *
 * @module domains/music/__tests__/services/artist-media-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

await vi.hoisted(() => import('@/test-utils/compute-only-cache-env'))

const m = vi.hoisted(() => ({
  getDetail: vi.fn(),
  getArtistRows: vi.fn(),
  getStaffRows: vi.fn(),
}))
vi.mock('@music/services/artist-detail', () => ({
  artistDetailService: { getDetail: m.getDetail },
}))
vi.mock('@media/repositories/artist-media', () => ({
  artistMediaRepository: { getMediaByArtistId: m.getArtistRows },
}))
vi.mock('@media/repositories/staff-media', () => ({
  staffMediaRepository: { getMediaByStaffId: m.getStaffRows },
}))

const { artistMediaService } = await import('@music/services/artist-media')

const row = (id: number, name: string) => ({
  id,
  mediaType: 'poster',
  src: `https://upload.wikimedia.org/${name}.jpg`,
  size: 'large',
})
const artist = (person: { malId: number } | null) => ({
  value: { id: 7, person },
  isStale: false,
})

beforeEach(() => {
  vi.resetAllMocks()
  m.getArtistRows.mockResolvedValue([row(1, 'own')])
  m.getStaffRows.mockResolvedValue([row(1, 'own'), row(2, 'staff')])
})

describe('artistMediaService.getGallery', () => {
  it('adds the linked person images that the artist does not have', async () => {
    m.getDetail.mockResolvedValue(artist({ malId: 70 }))

    const { value } = await artistMediaService.getGallery(7)

    expect(m.getStaffRows).toHaveBeenCalledWith(70)
    expect(value.map(({ url }) => url)).toEqual([
      'https://cdn.test/artist/7',
      'https://cdn.test/staff/70',
    ])
  })

  it('reads no staff images for an artist without a linked person', async () => {
    m.getDetail.mockResolvedValue(artist(null))

    expect((await artistMediaService.getGallery(7)).value).toHaveLength(1)
    expect(m.getStaffRows).not.toHaveBeenCalled()
  })

  it('fails for an unknown artist without reading images', async () => {
    m.getDetail.mockRejectedValue(new Error('not found'))

    await expect(artistMediaService.getGallery(7)).rejects.toThrow('not found')
    expect(m.getArtistRows).not.toHaveBeenCalled()
  })
})

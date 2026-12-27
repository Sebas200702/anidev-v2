/**
 * Tests for {@link mapArtistCard}.
 *
 * @module domains/music/__tests__/mappers/artist-card
 */
import { describe, expect, it, vi } from 'vitest'

const { buildMediaUrl } = vi.hoisted(() => ({
  buildMediaUrl: vi.fn(
    ({ entity_id }: { entity_id: number }) => `https://cdn.test/${entity_id}`
  ),
}))
vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl }))

const { mapArtistCard } = await import('@music/mappers/artist-card')

describe('mapArtistCard', () => {
  it('maps the counts and the staff portrait of a linked artist', () => {
    const card = mapArtistCard({
      id: 7,
      name: 'Yoko Kanno',
      malId: 1,
      songs: 20,
      anime: 11,
      staff: {
        name: 'Kanno, Yoko',
        givenName: null,
        familyName: null,
        aliases: [],
      },
    })

    expect(card).toEqual({
      id: 7,
      name: 'Yoko Kanno',
      malId: 1,
      songs: 20,
      anime: 11,
      imageUrl: 'https://cdn.test/1',
    })
    expect(buildMediaUrl).toHaveBeenCalledWith({
      entity: 'staff',
      type: 'poster',
      size: 'small',
      entity_id: 1,
    })
  })

  it('shows the artist own image before the staff portrait', () => {
    const card = mapArtistCard({
      id: 7,
      name: 'Yoko Kanno',
      malId: null,
      songs: 20,
      anime: 11,
      staff: null,
      media: [
        {
          id: 3,
          mediaType: 'poster',
          src: 'https://upload.wikimedia.org/a.jpg',
          size: 'large',
        },
      ],
    })

    expect(card.imageUrl).toBe('https://cdn.test/7')
    expect(card).not.toHaveProperty('media')
  })

  it('has no portrait when the artist is not linked to a staff row', () => {
    buildMediaUrl.mockClear()
    const card = mapArtistCard({
      id: 8,
      name: 'YOASOBI',
      malId: null,
      songs: 3,
      anime: 2,
      staff: null,
    })

    expect(card.imageUrl).toBeNull()
    expect(card.malId).toBeNull()
    expect(buildMediaUrl).not.toHaveBeenCalled()
  })

  it('hides the portrait of a staff row with another name', () => {
    const card = mapArtistCard({
      id: 9,
      name: 'Marie (Kana Hanazawa)',
      malId: 3,
      songs: 1,
      anime: 1,
      staff: {
        name: 'Marie',
        givenName: null,
        familyName: null,
        aliases: [],
      },
    })
    expect(card).toMatchObject({ imageUrl: null, malId: 3 })
    expect(card).not.toHaveProperty('staff')
  })
})

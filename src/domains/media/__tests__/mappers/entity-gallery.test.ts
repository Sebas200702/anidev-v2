import { describe, expect, it } from 'vitest'
import { untag } from '@media/__tests__/support/untag'
import { mapEntityGallery } from '@media/mappers/entity-gallery'

const MAL = 'https://cdn.myanimelist.net/images/characters'
const asset = (id: number, src: string, size: string | null = null) => ({
  id,
  mediaType: 'poster',
  src,
  size,
})

/** Rows as the repository returns them: ordered by priority, then id. */
const rows = [
  asset(9, 'https://s4.anilist.co/file/a.png'),
  asset(5, 'https://media.kitsu.app/characters/original.jpg', 'original'),
  asset(2, `${MAL}/9/310307.jpg`),
  asset(3, `${MAL}/9/310307.jpg?s=3a27`),
  asset(4, `${MAL}/2/62981.jpg`),
  asset(6, 'https://cdn.anidb.net/images/main/1.jpg'),
  asset(7, `${MAL}/2/questionmark_23.gif`),
  asset(8, 'https://cdn.anidb.net/images/main/2.jpg'),
]

describe('mapEntityGallery', () => {
  it('keeps priority order and drops placeholders and repeated pictures', () => {
    expect(mapEntityGallery('character', 40, rows).map((i) => i.id)).toEqual([
      9, 5, 2, 4, 6, 8,
    ])
  })

  it('addresses each image by the order /media resolves (by id)', () => {
    const urls = Object.fromEntries(
      mapEntityGallery('character', 40, rows).map((i) => [i.id, i.url])
    )
    const base = '/media/character/40/poster/default'
    expect(untag(urls)).toEqual({
      2: `${base}/1?source=myanimelist&r=2`,
      4: `${base}/3?source=myanimelist&r=2`,
      5: `${base}/1?source=kitsu&r=2`,
      6: `${base}/1?source=custom&r=2`,
      8: `${base}/2?source=custom&r=2`,
      9: `${base}/1?source=anilist&r=2`,
    })
  })

  it('returns nothing for an entity without real images', () => {
    expect(mapEntityGallery('staff', 1, [])).toEqual([])
    expect(mapEntityGallery('staff', 1, [asset(1, `${MAL}/na.gif`)])).toEqual(
      []
    )
  })

  it('leaves duplicates out without moving the other URLs', () => {
    const marked = rows.map((row) =>
      row.id === 2 ? { ...row, duplicateOf: 9 } : { ...row, duplicateOf: null }
    )
    const before = mapEntityGallery('character', 40, rows)
    const after = mapEntityGallery('character', 40, marked)

    // Row 3 is the same picture as row 2 and now stands for it.
    expect(after.map((i) => i.id)).toEqual([9, 5, 3, 4, 6, 8])
    expect(after.find((i) => i.id === 4)?.url).toBe(
      before.find((i) => i.id === 4)?.url
    )
    expect(untag(after.find((i) => i.id === 3)?.url)).toBe(
      '/media/character/40/poster/default/2?source=myanimelist&r=2'
    )
  })
})

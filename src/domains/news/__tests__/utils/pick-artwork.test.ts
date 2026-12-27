import { describe, expect, it } from 'vitest'
import { pickArtwork } from '@news/utils/pick-artwork'

const image = (id: number, type: string) => ({ id, type, url: '/x' })

describe('pickArtwork', () => {
  it('opens with the widest kind and adds two scenes, by lowest id', () => {
    const images = [
      image(9, 'poster'),
      image(7, 'background'),
      image(5, 'background'),
      image(8, 'banner'),
      image(6, 'screenshot'),
    ]

    expect(pickArtwork(images)).toEqual([
      { type: 'artwork', place: 'opening', mediaId: 8 },
      { type: 'artwork', place: 'inline', mediaId: 5 },
      { type: 'artwork', place: 'inline', mediaId: 7 },
    ])
    expect(pickArtwork([...images].reverse())).toEqual(pickArtwork(images))
  })

  it('opens with a poster when there is nothing wider, and no inline', () => {
    expect(pickArtwork([image(3, 'poster'), image(4, 'cover')])).toEqual([
      { type: 'artwork', place: 'opening', mediaId: 4 },
    ])
  })

  it('picks nothing without images', () => {
    expect(pickArtwork([])).toEqual([])
  })
})

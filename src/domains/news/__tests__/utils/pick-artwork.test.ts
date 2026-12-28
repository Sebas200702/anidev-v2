import { describe, expect, it } from 'vitest'
import { pickArtwork } from '@news/utils/pick-artwork'

const image = (id: number, type: string) => ({ id, type, url: `/x/${id}` })

describe('pickArtwork', () => {
  it('opens with the widest kind and adds scenes, by kind then lowest id', () => {
    const images = [
      image(9, 'poster'),
      image(7, 'background'),
      image(5, 'background'),
      image(8, 'banner'),
      image(6, 'screenshot'),
    ]

    expect(pickArtwork(images, 4)).toEqual([
      { type: 'artwork', place: 'opening', mediaId: 8 },
      { type: 'artwork', place: 'inline', mediaId: 5 },
      { type: 'artwork', place: 'inline', mediaId: 7 },
    ])
    expect(pickArtwork([...images].reverse(), 4)).toEqual(
      pickArtwork(images, 4)
    )
  })

  it('opens with a poster when there is nothing wider, and no inline', () => {
    expect(pickArtwork([image(3, 'poster'), image(4, 'cover')], 6)).toEqual([
      { type: 'artwork', place: 'opening', mediaId: 4 },
    ])
  })

  it('picks nothing without images', () => {
    expect(pickArtwork([], 6)).toEqual([])
  })

  const many = Array.from({ length: 9 }, (_, i) => image(i + 1, 'banner'))
  const inline = (paragraphs: number) =>
    pickArtwork(many, paragraphs).length - 1

  it('adds one inline image for every two paragraphs, four at most', () => {
    expect([1, 2, 3, 4, 6, 20].map(inline)).toEqual([0, 1, 1, 2, 3, 4])
  })

  it('never takes the same file twice', () => {
    const file = (id: number, v: string) => ({
      ...image(id, 'banner'),
      url: `/media/anime/1/banner/default/${id}?v=${v}&r=1`,
    })
    expect(pickArtwork([file(1, 'a'), file(2, 'a'), file(3, 'b')], 8)).toEqual([
      { type: 'artwork', place: 'opening', mediaId: 1 },
      { type: 'artwork', place: 'inline', mediaId: 3 },
    ])
  })
})

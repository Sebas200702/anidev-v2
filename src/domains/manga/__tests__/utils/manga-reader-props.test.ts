import { describe, expect, it } from 'vitest'
import { buildReaderProps } from '@manga/utils/manga-page/reader-props'

describe('buildReaderProps', () => {
  it('gives the player the manga title, cover and type', () => {
    expect(
      buildReaderProps({
        title: 'Berserk',
        imageUrl: 'https://img/b.jpg',
        type: 'manga',
        volumes: 41,
      })
    ).toEqual({
      title: 'Berserk',
      artworkUrl: 'https://img/b.jpg',
      mangaType: 'manga',
      volumes: 41,
    })
  })

  it('drops an unknown volume count and missing cover', () => {
    const props = buildReaderProps({
      title: 'X',
      imageUrl: null as unknown as string,
      type: 'manhwa',
      volumes: 0,
    })
    expect(props.artworkUrl).toBeUndefined()
    expect(props.volumes).toBeUndefined()
  })
})

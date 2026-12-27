import { describe, expect, it } from 'vitest'
import { mapMediaItems } from '@media/mappers/media-items'
import { isPickedSlot, toPictureTag } from '@media/utils/picture-tag'
import { buildAnimeAssetUrl } from '@anime/mappers/anime-carousel'
import { toLightSurfaceUrl } from '@utils/media-variant'

const row = (src: string) => ({
  id: 1,
  mediaType: 'poster',
  src,
  size: 'large',
})

describe('toPictureTag', () => {
  it('is short, stable and follows the source', () => {
    expect(toPictureTag('https://a/1.jpg')).toMatch(/^[0-9a-z]{1,7}$/)
    expect(toPictureTag('https://a/1.jpg')).toBe(
      toPictureTag('https://a/1.jpg')
    )
    expect(toPictureTag('https://a/1.jpg')).not.toBe(
      toPictureTag('https://a/2.jpg')
    )
  })

  it('gives a new picture at the same position another URL', () => {
    const [before] = mapMediaItems('anime', 1, [row('https://a/1.jpg')])
    const [after] = mapMediaItems('anime', 1, [row('https://a/2.jpg')])
    expect(before.url).toContain(`v=${toPictureTag('https://a/1.jpg')}`)
    expect(after.url).not.toBe(before.url)
  })
})

describe('slots served through a pick', () => {
  const art = (mediaType: string) => ({ ...row('https://a/1.png'), mediaType })

  it.each(['clearlogo', 'background'])(
    'emits no tag for the preferred %s, on either theme',
    (type) => {
      const urls = [
        buildAnimeAssetUrl(1, type, art(type)),
        mapMediaItems('anime', 1, [art(type)])[0].url,
      ]
      for (const url of urls) {
        expect(url).not.toContain('v=')
        expect(toLightSurfaceUrl(url)).not.toContain('v=')
      }
    }
  )

  it('tags the other positions and types', () => {
    expect(buildAnimeAssetUrl(1, 'background', art('background'), 2)).toContain(
      'v='
    )
    expect(buildAnimeAssetUrl(1, 'banner', art('banner'))).toContain('v=')
  })
})

describe('isPickedSlot', () => {
  it('covers the preferred logo and backdrop only', () => {
    expect(isPickedSlot('clearlogo')).toBe(true)
    expect(isPickedSlot('background', 1)).toBe(true)
    expect(isPickedSlot('background', 2)).toBe(false)
    expect(isPickedSlot('banner')).toBe(false)
  })
})

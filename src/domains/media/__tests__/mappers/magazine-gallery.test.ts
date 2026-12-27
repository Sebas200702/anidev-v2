/**
 * Stored logos of a magazine with the credit their licence asks for.
 *
 * @module domains/media/__tests__/mappers/magazine-gallery
 */
import { describe, expect, it } from 'vitest'
import { untag } from '@media/__tests__/support/untag'
import { mapMagazineGallery } from '@media/mappers/magazine-gallery'
import { parseMediaPath } from '@media/utils/image'
import { getGalleryCredits } from '@anime/components/anime-media-gallery/helpers'

const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/thumb'
const row = (id: number, over: Record<string, string | null> = {}) => ({
  id,
  mediaType: 'logo',
  src: `${COMMONS}/a/ab/${id}.svg/640px-${id}.svg.png`,
  size: null,
  license: 'Public domain',
  licenseUrl: null,
  author: null,
  filePageUrl: `https://commons.wikimedia.org/wiki/File:${id}.svg`,
  ...over,
})
const credited = {
  license: 'CC BY-SA 3.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
  author: 'Jane Doe',
}

describe('mapMagazineGallery', () => {
  it('keeps priority order, numbered as /media resolves it', () => {
    const urls = mapMagazineGallery(83, [row(9), row(2)]).map(({ url }) => url)
    const base = '/media/magazine/83/logo/default'
    expect(untag(urls)).toEqual([
      `${base}/1?source=custom&r=2`,
      `${base}/2?source=custom&r=2`,
    ])
  })

  it('credits a licence other than public domain', () => {
    const [item] = mapMagazineGallery(83, [row(1, credited)])
    expect(item.credit).toEqual({
      ...credited,
      fileUrl: 'https://commons.wikimedia.org/wiki/File:1.svg',
    })
  })

  it.each(['Public domain', 'public domain', 'PD-textlogo', 'CC0 1.0', null])(
    'credits nothing for %s',
    (license) => {
      const [item] = mapMagazineGallery(83, [row(1, { license })])
      expect(item.credit).toBeUndefined()
    }
  )

  it('links only absolute http(s) URLs', () => {
    const [item] = mapMagazineGallery(83, [
      row(1, {
        ...credited,
        licenseUrl: 'javascript:alert(1)',
        filePageUrl: '/wiki/File:1.svg',
      }),
    ])
    expect(item.credit).toMatchObject({ licenseUrl: null, fileUrl: null })
  })
})

describe('/media/magazine paths', () => {
  it('accepts logos only', () => {
    expect(parseMediaPath('magazine/83/logo')).toMatchObject({
      entityType: 'magazine',
      entityId: 83,
      mediaType: 'logo',
    })
    expect(() => parseMediaPath('magazine/83/poster')).toThrow()
  })
})

describe('getGalleryCredits', () => {
  it('names the image only when there are several', () => {
    const one = mapMagazineGallery(83, [row(1, credited)])
    expect(getGalleryCredits(one)).toMatchObject([{ name: '' }])
    const two = mapMagazineGallery(83, [row(1), row(2, credited)])
    expect(getGalleryCredits(two)).toMatchObject([{ name: 'Logo 2' }])
  })
})

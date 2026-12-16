import { describe, expect, it } from 'vitest'
import { buildOgImageUrl } from '@seo/utils/og-image/build-url'
import { parseOgImagePath } from '@seo/utils/og-image/params'

describe('buildOgImageUrl', () => {
  it('builds the overview url', () => {
    expect(buildOgImageUrl('anime', 1)).toBe('/og/anime/1.png')
  })

  it('builds a tab url', () => {
    expect(buildOgImageUrl('anime', 1, 'characters')).toBe(
      '/og/anime/1/characters.png'
    )
  })

  it('drops the overview tab', () => {
    expect(buildOgImageUrl('manga', 3, 'overview')).toBe('/og/manga/3.png')
  })

  it('round-trips through the parser', () => {
    const url = buildOgImageUrl('artist', 42, 'voices')
    expect(parseOgImagePath(url.replace(/^\/og\//, ''))).toMatchObject({
      section: 'artist',
      id: 42,
      tab: 'voices',
    })
  })
})

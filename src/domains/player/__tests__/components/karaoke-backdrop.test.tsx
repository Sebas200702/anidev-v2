/**
 * Cover selection and markup of the karaoke backdrop.
 *
 * @module domains/player/__tests__/components/karaoke-backdrop
 */
import { KaraokeBackdrop } from '@player/components/LyricsStage/KaraokeBackdrop'
import {
  BACKDROP_ANIME_WIDTH,
  BACKDROP_COVER_WIDTH,
  BACKDROP_LOOKS,
  getBackdropCandidates,
  getBackdropLook,
  getBackdropStyles,
} from '@player/components/LyricsStage/karaoke-backdrop'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

describe('getBackdropCandidates', () => {
  it('puts the anime background first, then the cover', () => {
    expect(
      getBackdropCandidates({
        animeId: 52991,
        artworkUrl: '/media/music/1/cover?source=a&r=2',
      })
    ).toEqual([
      `/media/anime/52991/background/1?r=2&w=${BACKDROP_ANIME_WIDTH}`,
      `/media/music/1/cover?source=a&r=2&w=${BACKDROP_COVER_WIDTH}`,
    ])
  })

  it('falls back to the cover without an anime', () => {
    expect(
      getBackdropCandidates({ artworkUrl: '/media/music/1/cover?r=2' })
    ).toEqual([`/media/music/1/cover?r=2&w=${BACKDROP_COVER_WIDTH}`])
  })

  it('leaves other hosts unchanged and ignores invalid ids', () => {
    expect(
      getBackdropCandidates({
        animeId: 0,
        artworkUrl: 'https://cdn.example/a.jpg',
      })
    ).toEqual(['https://cdn.example/a.jpg'])
  })

  it('is empty with nothing to draw (token gradient)', () => {
    expect(getBackdropCandidates({})).toEqual([])
  })
})

describe('KaraokeBackdrop', () => {
  it('is a decorative, pointer-transparent blurred layer', () => {
    const html = renderToStaticMarkup(
      <KaraokeBackdrop
        animeId={7}
        artworkUrl="/media/music/1/cover"
        look={BACKDROP_LOOKS.vivid}
      />
    )
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('blur(24px) saturate(1.2)')
    expect(html).toContain('scale(1.08)')
    expect(html).toContain('pointer-events-none')
    expect(html).toContain('will-change-transform')
    expect(html).toContain('alt=""')
    expect(html).toContain('loading="eager"')
    expect(html).toContain('decoding="async"')
    expect(html).toContain('/media/anime/7/background/1?r=2&amp;w=1280')
    expect(html).not.toContain('music/1/cover')
  })

  it('renders nothing without a cover', () => {
    expect(
      renderToStaticMarkup(<KaraokeBackdrop look={BACKDROP_LOOKS.vivid} />)
    ).toBe('')
  })
})

describe('getBackdropLook', () => {
  it('maps the preference to a look, off to none', () => {
    expect(getBackdropLook('off')).toBeUndefined()
    expect(getBackdropLook('vivid')).toBe(BACKDROP_LOOKS.vivid)
    expect(getBackdropLook('subtle')).toBe(BACKDROP_LOOKS.subtle)
  })

  it('vivid blurs less and darkens less than subtle', () => {
    const { vivid, subtle } = BACKDROP_LOOKS
    expect(vivid.blurPx).toBeGreaterThanOrEqual(20)
    expect(vivid.blurPx).toBeLessThanOrEqual(28)
    expect(vivid.blurPx).toBeLessThan(subtle.blurPx)
    expect(vivid.baseScrim).toBeLessThan(subtle.baseScrim)
    expect(getBackdropStyles(vivid).image.filter).toContain('blur(24px)')
  })
})

import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const { frame } = await import('@seo/services/og-image/template/frame')
const { OG_COLORS } = await import('@seo/constants/og-image')
const { renderOgImage } = await import('@seo/services/og-image/render')
const { sharp } = await import('@media/utils/sharp')

const card = {
  section: 'anime',
  kicker: 'TV · Spring 1998 · Finished Airing',
  title: 'Cowboy Bebop',
  facts: ['26 episodes', 'Sunrise'],
  tab: 'characters',
  tabLabel: 'Characters & Voice Actors',
  poster: null,
  shape: 'poster',
} as const

describe('renderOgImage', () => {
  it('returns a 1200x630 PNG', async () => {
    const png = await renderOgImage(card)
    const meta = await sharp(png).metadata()
    expect(meta.format).toBe('png')
    expect(meta.width).toBe(1200)
    expect(meta.height).toBe(630)
  })

  it('renders every frame shape without an image (media plates)', async () => {
    for (const shape of ['portrait', 'round', 'square', 'logo'] as const) {
      const png = await renderOgImage({
        ...card,
        shape,
        tab: undefined,
        tabLabel: undefined,
      })
      const meta = await sharp(png).metadata()
      expect([meta.width, meta.height]).toEqual([1200, 630])
    }
  }, 30_000)

  it('renders a square card with a very long title', async () => {
    const png = await renderOgImage({
      ...card,
      shape: 'square',
      title: 'A very long title '.repeat(30),
    })
    const meta = await sharp(png).metadata()
    expect([meta.width, meta.height]).toEqual([1200, 630])
  })

  it('renders the branded default', async () => {
    const png = await renderOgImage({
      section: 'default',
      kicker: 'Anime · Manga · Anime music',
      title: 'Discover anime, manga & anime music',
      facts: [],
      genres: ['Anime', 'Manga', 'Music'],
      poster: null,
      shape: 'brand',
    })
    expect((await sharp(png).metadata()).width).toBe(1200)
  })

  it('renders the overview row (score box and genre chips)', async () => {
    const png = await renderOgImage({
      ...card,
      tab: undefined,
      tabLabel: undefined,
      genres: ['Action', 'Sci-Fi', 'Space'],
      stat: { label: 'Score', value: '8.75', isScore: true, note: 'Rank #51' },
    })
    expect((await sharp(png).metadata()).width).toBe(1200)
  })

  it('renders every tab detail (avatars, figures, songs)', async () => {
    const dot =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
    for (const extra of [
      { kind: 'avatars', images: [dot, dot, dot], label: 'Characters' },
      { kind: 'numeral', value: '26', label: 'Episodes' },
      { kind: 'disc', value: '5', label: '1 OP · 4 ED' },
      {
        kind: 'songs',
        songs: [{ badge: 'OP', title: 'Tank!', artist: 'The Seatbelts' }],
        label: '1 OP · 4 ED',
      },
    ] as const) {
      const png = await renderOgImage({
        ...card,
        stat: { label: 'Anime', value: '291', note: 'Avg score ★ 6.82' },
        backdrop: dot,
        poster: dot,
        extra,
      })
      const meta = await sharp(png).metadata()
      expect([meta.width, meta.height]).toEqual([1200, 630])
    }
  }, 30_000)
})

describe('art frame of a logo', () => {
  const background = (shape: 'logo' | 'logo-art') =>
    frame({ ...card, shape }).props.style?.backgroundColor

  it('puts a stored studio logo on the mid-gray plate, others stay dark', () => {
    expect(background('logo-art')).toBe(OG_COLORS.logoPlate)
    expect(background('logo')).toBe(OG_COLORS.surfaceRaised)
  })
})

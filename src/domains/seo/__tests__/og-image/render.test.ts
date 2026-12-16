import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const { renderOgImage } = await import('@seo/services/og-image/render')
const { sharp } = await import('@media/utils/sharp')

const card = {
  section: 'anime',
  kicker: 'ANIME · CHARACTERS & VOICE ACTORS',
  title: 'Cowboy Bebop',
  facts: ['TV', '1998', '26 episodes', 'Score 8.75'],
  tabLabel: 'Characters & Voice Actors',
  poster: null,
  shape: 'portrait',
} as const

describe('renderOgImage', () => {
  it('returns a 1200x630 PNG', async () => {
    const png = await renderOgImage(card)
    const meta = await sharp(png).metadata()
    expect(meta.format).toBe('png')
    expect(meta.width).toBe(1200)
    expect(meta.height).toBe(630)
  })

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
      kicker: 'ANIDEV',
      title: 'Discover Anime, Manga & Anime Music',
      facts: [],
      poster: null,
      shape: 'brand',
    })
    expect((await sharp(png).metadata()).width).toBe(1200)
  })

  it('renders every detail at once (badge, chips, avatars, sticker)', async () => {
    const dot =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
    for (const extra of [
      { kind: 'avatars', images: [dot, dot, dot], label: 'CAST' },
      { kind: 'numeral', value: '26', label: 'EPISODES' },
      { kind: 'disc', value: '5', label: '1 OP · 4 ED' },
    ] as const) {
      const png = await renderOgImage({
        ...card,
        genres: ['Action', 'Sci-Fi', 'Space'],
        score: '8.75',
        backdrop: dot,
        poster: dot,
        extra,
      })
      const meta = await sharp(png).metadata()
      expect([meta.width, meta.height]).toEqual([1200, 630])
    }
  })
})

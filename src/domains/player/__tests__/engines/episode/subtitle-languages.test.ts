/**
 * Unit tests for the provider subtitle → player track conversion.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it } from 'vitest'
import { toPlayerSubtitles } from '@player/engines/episode/languages/subtitles'

const track = (id: number, language: string, label: string) => ({
  id,
  language,
  label,
  url: `/vtt/${id}`,
})

describe('toPlayerSubtitles', () => {
  const tracks = [track(1, 'en', 'English'), track(2, 'es', 'Español')]

  it('uses the canonical language and label sent by the server', () => {
    expect(toPlayerSubtitles(tracks)).toEqual([
      { src: '/vtt/1', srcLang: 'en', label: 'English', default: false },
      { src: '/vtt/2', srcLang: 'es', label: 'Español', default: false },
    ])
  })

  it('selects the track of the chosen language by default', () => {
    expect(
      toPlayerSubtitles(tracks, 'es').map(({ default: isDefault }) => isDefault)
    ).toEqual([false, true])
  })

  it('keeps one track per language', () => {
    expect(
      toPlayerSubtitles([...tracks, track(3, 'en', 'English')])
    ).toHaveLength(2)
  })
})

describe('toPlayerSubtitles bound to the source', () => {
  const tracks = [
    {
      id: 1,
      provider: 'kiwi',
      language: 'en',
      label: 'English',
      url: '/kiwi-en',
    },
    {
      id: 2,
      provider: 'arc',
      language: 'en',
      label: 'English',
      url: '/arc-en',
    },
    {
      id: 3,
      provider: 'opensubtitles',
      language: 'es',
      label: 'Español',
      url: '/os-es',
    },
  ]

  it('takes the track of the playing source for each language', () => {
    const picked = toPlayerSubtitles(tracks, 'en', 'arc')
    expect(picked.map(({ src }) => src)).toEqual(['/arc-en', '/os-es'])
    expect(picked[0]?.default).toBe(true)
  })

  it('falls back to the first track in server order', () => {
    expect(
      toPlayerSubtitles(tracks, 'en', 'zoro').map(({ src }) => src)
    ).toEqual(['/kiwi-en', '/os-es'])
  })
})

describe('toPlayerSubtitles choice order', () => {
  const tracksOf = (...providers: string[]) =>
    providers.map((provider, id) => ({
      id,
      provider,
      language: 'en',
      url: `/${provider}`,
    }))
  const pick = (playing: string, ...providers: string[]) =>
    toPlayerSubtitles(tracksOf(...providers), 'en', playing)[0]?.src

  it('takes the own track over one of the same file', () => {
    expect(pick('aniyan', 'sun', 'nineanime', 'aniyan')).toBe('/aniyan')
  })

  it('takes a track of the same file over another provider', () => {
    expect(pick('aniyan', 'opensubtitles', 'sun', 'justanime')).toBe(
      '/justanime'
    )
  })

  it('shares no file with a playing source outside the group', () => {
    expect(pick('sun', 'bee', 'nineanime')).toBe('/bee')
  })

  it('leaves opensubtitles last', () => {
    expect(pick('sun', 'opensubtitles', 'bee')).toBe('/bee')
    expect(pick('sun', 'opensubtitles')).toBe('/opensubtitles')
  })
})

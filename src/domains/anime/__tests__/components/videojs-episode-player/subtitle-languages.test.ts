/**
 * Unit tests for the provider subtitle → player track conversion.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/subtitle-languages
 */
import { describe, expect, it } from 'vitest'
import { toPlayerSubtitles } from '@anime/components/videojs-episode-player/subtitle-languages'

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

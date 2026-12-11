/**
 * Unit tests for the single-visible-subtitle-track enforcement.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/subtitle-track-modes
 */
import { describe, expect, it } from 'vitest'
import { enforceSingleSubtitleTrack } from '@anime/components/videojs-episode-player/subtitle-track-modes'

type Mode = 'showing' | 'disabled' | 'hidden'
const track = (kind: string, label: string, mode: Mode) => ({
  kind,
  label,
  mode,
})

describe('enforceSingleSubtitleTrack', () => {
  it('shows only the chosen label and disables the other subtitle tracks', () => {
    const tracks = [
      track('subtitles', 'English', 'showing'),
      track('subtitles', 'Español', 'showing'),
      track('subtitles', 'Indonesia', 'disabled'),
    ]
    enforceSingleSubtitleTrack(tracks, 'Español')
    expect(tracks.map(({ mode }) => mode)).toEqual([
      'disabled',
      'showing',
      'disabled',
    ])
  })

  it('disables every subtitle track when no label is chosen', () => {
    const tracks = [
      track('subtitles', 'English', 'showing'),
      track('captions', 'Español', 'showing'),
    ]
    enforceSingleSubtitleTrack(tracks, null)
    expect(tracks.every(({ mode }) => mode === 'disabled')).toBe(true)
  })

  it('leaves chapters and metadata tracks alone', () => {
    const tracks = [
      track('chapters', 'Chapters', 'hidden'),
      track('metadata', 'thumbnails', 'hidden'),
      track('subtitles', 'English', 'showing'),
    ]
    enforceSingleSubtitleTrack(tracks, null)
    expect(tracks.map(({ mode }) => mode)).toEqual([
      'hidden',
      'hidden',
      'disabled',
    ])
  })
})

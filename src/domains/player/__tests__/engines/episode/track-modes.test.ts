/**
 * Unit tests for the single-visible-subtitle-track enforcement.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it } from 'vitest'
import {
  enforceSingleSubtitleTrack,
  swapSubtitleMode,
} from '@player/engines/episode/languages/track-modes'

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
      'hidden',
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

describe('swapSubtitleMode', () => {
  it('moves only the active subtitle track between hidden and showing', () => {
    const tracks = [
      track('subtitles', 'Español', 'hidden'),
      track('subtitles', 'English', 'disabled'),
      track('chapters', 'chapters', 'hidden'),
    ]
    swapSubtitleMode(tracks, 'hidden', 'showing')
    expect(tracks.map(({ mode }) => mode)).toEqual([
      'showing',
      'disabled',
      'hidden',
    ])
    swapSubtitleMode(tracks, 'showing', 'hidden')
    expect(tracks[0]?.mode).toBe('hidden')
  })
})

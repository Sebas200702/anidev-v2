/**
 * Unit tests for the single-visible-subtitle-track enforcement.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it } from 'vitest'
import {
  enforceSingleSubtitleTrack,
  guardSingleSubtitleTrack,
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

describe('guardSingleSubtitleTrack', () => {
  const list = (tracks: ReturnType<typeof track>[]) => {
    const listeners = new Map<string, () => void>()
    return Object.assign([...tracks], {
      addEventListener: (type: string, fn: () => void) =>
        void listeners.set(type, fn),
      removeEventListener: (type: string) => void listeners.delete(type),
      fire: (type: string) => listeners.get(type)?.(),
      has: (type: string) => listeners.has(type),
    })
  }

  it('disables a track the browser turned on by itself', () => {
    const tracks = list([
      track('subtitles', 'Español', 'hidden'),
      track('subtitles', 'English', 'disabled'),
    ])
    guardSingleSubtitleTrack(
      tracks,
      () => 'Español',
      () => false
    )
    const second = tracks[1]
    if (!second) throw new Error('missing track')
    second.mode = 'showing'
    tracks.fire('change')
    expect(tracks.map(({ mode }) => mode)).toEqual(['hidden', 'disabled'])
  })

  it('keeps the chosen track hidden so only our overlay draws it', () => {
    const tracks = list([track('subtitles', 'Español', 'disabled')])
    guardSingleSubtitleTrack(
      tracks,
      () => 'Español',
      () => false
    )
    const first = tracks[0]
    if (!first) throw new Error('missing track')
    first.mode = 'showing'
    tracks.fire('change')
    expect(tracks[0]?.mode).toBe('hidden')
  })

  it('lets the browser draw the chosen track while native picture-in-picture runs', () => {
    const tracks = list([track('subtitles', 'Español', 'showing')])
    guardSingleSubtitleTrack(
      tracks,
      () => 'Español',
      () => true
    )
    tracks.fire('change')
    expect(tracks[0]?.mode).toBe('showing')
  })

  it('follows the label as it changes and stops when disposed', () => {
    const tracks = list([
      track('subtitles', 'Español', 'disabled'),
      track('subtitles', 'English', 'showing'),
    ])
    let label: string | null = 'Español'
    const stop = guardSingleSubtitleTrack(
      tracks,
      () => label,
      () => false
    )
    label = 'English'
    tracks.fire('addtrack')
    expect(tracks.map(({ mode }) => mode)).toEqual(['disabled', 'hidden'])
    stop()
    expect(tracks.has('change')).toBe(false)
  })
})

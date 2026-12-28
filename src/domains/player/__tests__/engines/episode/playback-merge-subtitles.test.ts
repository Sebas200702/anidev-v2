/**
 * Subtitle tracks are merged by file, since their ids are list positions.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it } from 'vitest'
import { mergePlayback } from '@player/engines/episode/playback'
import type {
  EpisodeSubtitleTrack,
  PlaybackData,
} from '@player/engines/episode/types'
import { playbackData } from '@player/__tests__/helpers/episode'
import { track } from '@player/__tests__/support/playback-update-rig'

const data = (subtitles: EpisodeSubtitleTrack[]): PlaybackData => ({
  ...playbackData(),
  subtitles,
})
/** A later answer: positions are numbered again and URLs signed again. */
const answer = (...files: [string, string][]) =>
  data(
    files.map(([provider, language], index) =>
      track(index + 1, provider, language, 'again')
    )
  )
const held = data([track(1, 'sun', 'en'), track(2, 'sun', 'es')])

const names = ({ subtitles }: PlaybackData) =>
  subtitles.map(({ provider, language }) => `${provider}.${language}`)
const ids = ({ subtitles }: PlaybackData) => subtitles.map(({ id }) => id)

describe('mergePlayback subtitles', () => {
  it('adds a track inserted ahead of held ones, each listed once', () => {
    const merged = mergePlayback(
      held,
      answer(['bee', 'en'], ['sun', 'en'], ['sun', 'es'])
    )

    expect(names(merged)).toEqual(['bee.en', 'sun.en', 'sun.es'])
    expect(merged.subtitles[1]).toBe(held.subtitles[0])
    expect(merged.subtitles[2]).toBe(held.subtitles[1])
    expect(new Set(ids(merged)).size).toBe(3)
  })

  it('drops the track that left, whatever its position', () => {
    const merged = mergePlayback(held, answer(['sun', 'es']))

    expect(merged.subtitles).toEqual([held.subtitles[1]])
  })

  it('follows a reorder of the server', () => {
    const merged = mergePlayback(held, answer(['sun', 'es'], ['sun', 'en']))

    expect(merged.subtitles).toEqual([held.subtitles[1], held.subtitles[0]])
  })

  it('returns the held playback for a re-signed identical list', () => {
    expect(mergePlayback(held, answer(['sun', 'en'], ['sun', 'es']))).toBe(held)
  })

  it('stays unchanged once a newcomer got a free id', () => {
    const files: [string, string][] = [
      ['bee', 'en'],
      ['sun', 'en'],
      ['sun', 'es'],
    ]
    const merged = mergePlayback(held, answer(...files))

    expect(mergePlayback(merged, answer(...files))).toBe(merged)
  })

  it('keeps two files of one provider and language apart', () => {
    const other = { ...track(2, 'sun', 'en'), url: '/api/stream/a/vtt/other' }
    const merged = mergePlayback(held, data([other, track(1, 'sun', 'en')]))

    expect(merged.subtitles.map(({ url }) => url)).toEqual([
      other.url,
      held.subtitles[0].url,
    ])
    expect(new Set(ids(merged)).size).toBe(2)
  })

  it('takes a URL with no file part as the file itself', () => {
    const at = (url: string) => ({ ...track(1, 'sun', 'en'), url })
    const before = data([at('/subs/a')])

    expect(mergePlayback(before, data([at('/subs/a')]))).toBe(before)
    expect(mergePlayback(before, data([at('/subs/b')])).subtitles).toEqual([
      at('/subs/b'),
    ])
  })
})

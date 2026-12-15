/**
 * Music casts in both modes: the music video, or the audio track.
 *
 * @module domains/player/__tests__/engines/audio/music-cast-target
 */
import { musicCastTarget } from '@player/engines/audio/cast-target'
import { toContentType } from '@player/cast/receiver/util'
import type { MusicItem } from '@player/types'
import { describe, expect, it } from 'vitest'

const item = {
  uid: 'music:1',
  kind: 'music',
  resourceId: 'music:1',
  title: 'Yuusha',
  subtitle: 'YOASOBI',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId: 1, mode: 'audio' },
} as MusicItem

const media = (src: string, currentTime = 12) =>
  ({ src, currentTime }) as unknown as HTMLMediaElement

describe('musicCastTarget', () => {
  it('casts the audio track as audio', () => {
    const audio = media('http://localhost/media/music/1/audio')
    const target = musicCastTarget(item, audio, audio)
    expect(target).toMatchObject({
      url: audio.src,
      format: 'audio',
      position: 12,
    })
    expect(toContentType('audio')).toBe('audio/mpeg')
  })

  it('casts the music video as mp4', () => {
    const audio = media('a')
    const video = media('http://localhost/media/music/1/video')
    expect(musicCastTarget(item, video, audio)?.format).toBe('mp4')
  })

  it('has nothing to cast before a source is set', () => {
    const audio = media('')
    expect(musicCastTarget(item, audio, audio)).toBeUndefined()
  })
})

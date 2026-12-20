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
      format: 'ogg',
      position: 12,
    })
    expect(toContentType(target?.format ?? '')).toMatch(/^audio\//)
  })

  it('casts the music video with its own type', () => {
    const audio = media('a')
    const proxied = media('http://localhost/media/music/1/video')
    expect(musicCastTarget(item, proxied, audio)?.format).toBe('webm')
    const mp4 = media('http://localhost/files/clip.mp4')
    expect(musicCastTarget(item, mp4, audio)?.format).toBe('mp4')
  })

  it('describes the song with artist, anime and cover', () => {
    const audio = media('http://localhost/media/music/1/audio')
    const full = {
      ...item,
      artworkUrl: '/media/cover.jpg',
      payload: { musicId: 1, mode: 'audio', animeTitle: 'Frieren' },
    } as MusicItem
    expect(musicCastTarget(full, audio, audio)?.metadata).toEqual({
      kind: 'music',
      title: 'Yuusha',
      artist: 'YOASOBI',
      album: 'Frieren',
      images: ['/media/cover.jpg'],
    })
    expect(musicCastTarget(item, audio, audio)?.metadata?.images).toEqual([])
  })

  it('has nothing to cast before a source is set', () => {
    const audio = media('')
    expect(musicCastTarget(item, audio, audio)).toBeUndefined()
  })
})

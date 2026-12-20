/**
 * Cast format of a music source: real type, never a forced one (S5).
 *
 * @module domains/player/__tests__/engines/audio/music-cast-format
 */
import { getMusicCastFormat } from '@player/engines/audio/cast-format'
import { toContentType } from '@player/cast/receiver/util'
import { describe, expect, it } from 'vitest'

const typeOf = (url: string, isAudio: boolean) =>
  toContentType(getMusicCastFormat(url, isAudio))

describe('getMusicCastFormat', () => {
  it('maps audio extensions to audio content types', () => {
    expect(typeOf('/a/track.mp3', true)).toBe('audio/mpeg')
    expect(typeOf('/a/track.m4a?x=1', true)).toBe('audio/mp4')
    expect(typeOf('/a/track.webm', true)).toBe('audio/webm')
  })

  it('uses an audio type for the extensionless proxy path', () => {
    expect(typeOf('/media/music/7/audio', true)).toMatch(/^audio\//)
  })

  it('keeps the real type of a video that is not webm', () => {
    expect(typeOf('/a/clip.mp4', false)).toBe('video/mp4')
    expect(typeOf('/a/clip.mkv', false)).toBe('video/x-matroska')
    expect(typeOf('/a/clip.webm', false)).toBe('video/webm')
  })

  it('treats an extensionless video as the relayed WebM themes', () => {
    expect(typeOf('/media/music/7/video?version=2', false)).toBe('video/webm')
  })
})

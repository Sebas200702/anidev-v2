/**
 * Tests for the URLs and metadata handed to the cast receiver.
 *
 * @module domains/player/__tests__/cast/receiver
 */
import {
  buildReceiverMedia,
  isReceiverReachable,
  toContentType,
} from '@player/cast/receiver'
import type { CastTarget } from '@player/types'
import { describe, expect, it } from 'vitest'

const target = (patch: Partial<CastTarget> = {}): CastTarget => ({
  url: '/api/stream/42/1700086400/abc',
  format: 'hls',
  title: 'Episode 3',
  position: 12.5,
  ...patch,
})

describe('buildReceiverMedia', () => {
  it('makes proxy URLs absolute against the page origin', () => {
    const media = buildReceiverMedia(target(), 'https://anidev.app')
    expect(media?.contentUrl).toBe(
      'https://anidev.app/api/stream/42/1700086400/abc'
    )
    expect(media?.contentType).toBe('application/x-mpegURL')
    expect(media?.startAt).toBe(12.5)
  })

  it('keeps absolute URLs and carries the metadata', () => {
    const media = buildReceiverMedia(
      target({
        url: 'https://cdn.example.org/a.mp4',
        format: 'mp4',
        subtitle: 'Frieren',
        artworkUrl: '/media/anime/1/poster.jpg',
      }),
      'https://anidev.app'
    )
    expect(media).toMatchObject({
      contentUrl: 'https://cdn.example.org/a.mp4',
      contentType: 'video/mp4',
      subtitle: 'Frieren',
      artworkUrl: 'https://anidev.app/media/anime/1/poster.jpg',
    })
  })

  it('refuses an origin the TV cannot reach', () => {
    expect(
      buildReceiverMedia(target(), 'http://localhost:4321')
    ).toBeUndefined()
    expect(buildReceiverMedia(target(), 'http://anidev.app')).toBeUndefined()
  })
})

describe('buildReceiverMedia subtitles', () => {
  it('makes the WebVTT URLs absolute on the receiver origin', () => {
    const media = buildReceiverMedia(
      target({
        textTracks: [
          { url: '/api/stream/1/es.vtt', language: 'es', label: 'ES' },
          {
            url: 'https://cdn.example.org/en.vtt',
            language: 'en',
            label: 'EN',
          },
        ],
        activeTextLanguage: 'es',
      }),
      'https://anidev.app'
    )
    expect(media?.textTracks).toEqual([
      {
        url: 'https://anidev.app/api/stream/1/es.vtt',
        language: 'es',
        label: 'ES',
      },
      { url: 'https://cdn.example.org/en.vtt', language: 'en', label: 'EN' },
    ])
    expect(media?.activeTextLanguage).toBe('es')
  })

  it('leaves media without subtitles untouched', () => {
    const media = buildReceiverMedia(target(), 'https://anidev.app')
    expect(media?.textTracks).toBeUndefined()
    expect(media?.activeTextLanguage).toBeUndefined()
  })
})

describe('isReceiverReachable', () => {
  it('needs a public https origin', () => {
    expect(isReceiverReachable('https://anidev.app')).toBe(true)
    expect(isReceiverReachable('https://127.0.0.1')).toBe(false)
    expect(isReceiverReachable('https://localhost')).toBe(false)
    expect(isReceiverReachable('not a url')).toBe(false)
  })
})

describe('toContentType', () => {
  it('maps formats and falls back to mp4', () => {
    expect(toContentType('m3u8')).toBe('application/x-mpegURL')
    expect(toContentType('webm')).toBe('video/webm')
    expect(toContentType('weird')).toBe('video/mp4')
  })
})

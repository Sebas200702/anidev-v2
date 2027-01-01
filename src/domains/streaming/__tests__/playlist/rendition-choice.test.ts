/**
 * Tests for the server-side pick of quality and audio in a master playlist.
 *
 * @module domains/streaming/__tests__/playlist/rendition-choice
 */
import { describe, expect, it } from 'vitest'
import { applyRenditionChoice } from '@streaming/playlist/rendition-choice'

const AUDIO_JA =
  '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud",NAME="Japanese",LANGUAGE="ja",DEFAULT=YES,AUTOSELECT=YES,URI="ja.m3u8"'
const AUDIO_ES =
  '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud",NAME="Spanish",LANGUAGE="spa",DEFAULT=NO,URI="es.m3u8"'
const SUBS =
  '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English",LANGUAGE="en",URI="en.vtt"'
const V1080 = '#EXT-X-STREAM-INF:BANDWIDTH=5500000,RESOLUTION=1920x1080'
const V720 = '#EXT-X-STREAM-INF:BANDWIDTH=2500000,RESOLUTION=1280x720'
const MASTER = [
  '#EXTM3U',
  AUDIO_JA,
  AUDIO_ES,
  SUBS,
  V1080,
  '1080.m3u8',
  V720,
  '720.m3u8',
].join('\n')

describe('applyRenditionChoice', () => {
  it('leaves the playlist as it is without a choice', () => {
    expect(applyRenditionChoice(MASTER, {})).toBe(MASTER)
  })

  it('keeps only the variants of the chosen height', () => {
    const lines = applyRenditionChoice(MASTER, { height: 720 }).split('\n')
    expect(lines).toContain(V720)
    expect(lines).toContain('720.m3u8')
    expect(lines).not.toContain(V1080)
    expect(lines).not.toContain('1080.m3u8')
    expect(lines).toContain(AUDIO_JA)
  })

  it('keeps the chosen audio as the default one', () => {
    const lines = applyRenditionChoice(MASTER, { audio: 'es' }).split('\n')
    expect(lines).not.toContain(AUDIO_JA)
    expect(lines).toContain(
      '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="aud",NAME="Spanish",LANGUAGE="spa",URI="es.m3u8",DEFAULT=YES,AUTOSELECT=YES'
    )
    expect(lines).toContain(SUBS)
    expect(lines).toContain('1080.m3u8')
  })

  it('keeps everything when nothing matches', () => {
    expect(applyRenditionChoice(MASTER, { height: 480, audio: 'fr' })).toBe(
      MASTER
    )
  })

  it('picks inside every audio group', () => {
    const second = (line: string) => line.replace('"aud"', '"aud-hd"')
    const text = [
      '#EXTM3U',
      AUDIO_JA,
      AUDIO_ES,
      second(AUDIO_JA),
      second(AUDIO_ES),
      V720,
      '720.m3u8',
    ].join('\n')
    const audio = applyRenditionChoice(text, { audio: 'es' })
      .split('\n')
      .filter((line) => line.includes('TYPE=AUDIO'))
    expect(audio).toHaveLength(2)
    expect(audio.every((line) => line.includes('LANGUAGE="spa"'))).toBe(true)
  })

  it('reads a uri that follows blank lines and comments, with CRLF', () => {
    const text = `#EXTM3U\r\n${V1080}\r\n\r\n#note\r\n1080.m3u8\r\n${V720}\r\n720.m3u8`
    const lines = applyRenditionChoice(text, { height: 720 }).split('\n')
    expect(lines).not.toContain('1080.m3u8')
    expect(lines).toContain('720.m3u8')
  })

  it('never touches a media playlist', () => {
    const media = '#EXTM3U\n#EXTINF:6,\nseg-1.ts'
    expect(applyRenditionChoice(media, { height: 720, audio: 'es' })).toBe(
      media
    )
  })
})

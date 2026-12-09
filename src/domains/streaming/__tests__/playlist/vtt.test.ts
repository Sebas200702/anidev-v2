/**
 * Unit tests for SRT -> WEBVTT subtitle normalization.
 *
 * @module domains/streaming/__tests__/playlist/vtt
 */
import { describe, expect, it } from 'vitest'
import { normalizeToWebVtt } from '../../playlist/vtt'

describe('normalizeToWebVtt', () => {
  it('returns existing WEBVTT content with CRLF normalized and BOM stripped', () => {
    const raw =
      '\uFEFFWEBVTT\r\n\r\n00:00:01.000 --> 00:00:04.000\r\nHello, world!\r\n'
    expect(normalizeToWebVtt(raw)).toBe(
      'WEBVTT\n\n00:00:01.000 --> 00:00:04.000\nHello, world!\n'
    )
  })

  it('returns plain WEBVTT unchanged', () => {
    const raw = 'WEBVTT\n\n00:00:01.000 --> 00:00:04.000\nHi\n'
    expect(normalizeToWebVtt(raw)).toBe(raw)
  })

  it('converts SRT cue timestamps to WEBVTT and prepends WEBVTT header', () => {
    const srt = [
      '\uFEFF1',
      '00:00:01,876 --> 00:00:05,422',
      'Hello, Spike!',
      '',
      '2',
      '00:00:06,000 --> 00:00:09,125',
      'See you, space cowboy.',
      '',
    ].join('\r\n')

    expect(normalizeToWebVtt(srt)).toBe(
      [
        'WEBVTT',
        '',
        '1',
        '00:00:01.876 --> 00:00:05.422',
        'Hello, Spike!',
        '',
        '2',
        '00:00:06.000 --> 00:00:09.125',
        'See you, space cowboy.',
        '',
      ].join('\n')
    )
  })

  it('preserves commas inside cue dialogue lines', () => {
    const srt = '1\n00:01:02,345 --> 00:01:05,678\nOne, two, three.\n'
    expect(normalizeToWebVtt(srt)).toBe(
      'WEBVTT\n\n1\n00:01:02.345 --> 00:01:05.678\nOne, two, three.\n'
    )
  })
})

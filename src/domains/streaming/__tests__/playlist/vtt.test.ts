/**
 * Unit tests for SRT -> WEBVTT subtitle normalization.
 *
 * @module domains/streaming/__tests__/playlist/vtt
 */
import { describe, expect, it } from 'vitest'
import { normalizeToWebVtt } from '@streaming/playlist/vtt'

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

  describe('ASS input', () => {
    const ass = [
      '[Script Info]',
      'ScriptType: v4.00+',
      '',
      '[V4+ Styles]',
      'Format: Name, Fontname',
      'Style: Default,Arial',
      '',
      '[Events]',
      'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
      'Dialogue: 0,0:00:06.00,0:00:09.50,Default,,0,0,0,,See you, {\\i1}space{\\i0} cowboy.',
      'Dialogue: 0,0:00:01.05,0:00:04.00,Default,,0,0,0,,Hello, Spike!\\NSecond line',
      'Comment: 0,0:00:10.00,0:00:11.00,Default,,0,0,0,,not a cue',
      'Dialogue: 0,0:00:12.00,0:00:13.00,Default,,0,0,0,,{\\p1}m 0 0 l 10 10{\\p0}',
      'Dialogue: 0,0:00:14.00,0:00:15.00,Default,,0,0,0,,Tom & <Jerry>',
    ].join('\r\n')

    it('converts Dialogue events into sorted WEBVTT cues', () => {
      expect(normalizeToWebVtt(ass)).toBe(
        [
          'WEBVTT',
          '',
          '00:00:01.050 --> 00:00:04.000',
          'Hello, Spike!',
          'Second line',
          '',
          '00:00:06.000 --> 00:00:09.500',
          'See you, <i>space</i> cowboy.',
          '',
          '00:00:14.000 --> 00:00:15.000',
          'Tom &amp; &lt;Jerry&gt;',
          '',
        ].join('\n')
      )
    })

    it('honors the Format line field order', () => {
      const reordered = [
        '[Events]',
        'Format: Start, End, Text',
        'Dialogue: 1:02:03.45,1:02:05.00,Hi, there',
      ].join('\n')
      expect(normalizeToWebVtt(reordered)).toBe(
        'WEBVTT\n\n01:02:03.450 --> 01:02:05.000\nHi, there\n'
      )
    })
  })
})

describe('normalizeToWebVtt mojibake repair', () => {
  it('repairs double-encoded accents and dashes in cues', () => {
    const raw = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\ncuÃ¡l â€” Â¿no?\n'
    expect(normalizeToWebVtt(raw)).toContain('cuál — ¿no?')
  })

  it('keeps correct text and legitimate Ã untouched', () => {
    const raw = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nÃngel — ¿qué?\n'
    expect(normalizeToWebVtt(raw)).toContain('Ãngel — ¿qué?')
  })
})

describe('normalizeToWebVtt mixed encodings', () => {
  it('repairs broken lines without touching correct ones', () => {
    const raw = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\ncorrecto: á\ncuÃ¡l\n'
    const out = normalizeToWebVtt(raw)
    expect(out).toContain('correcto: á\ncuál')
  })
})

import { describe, expect, it } from 'vitest'
import {
  buildChapterCues,
  buildChaptersVtt,
  formatVttTime,
} from '@player/engines/episode/chapters/vtt'

describe('formatVttTime', () => {
  it('formats hours, minutes, seconds and milliseconds', () => {
    expect(formatVttTime(0)).toBe('00:00:00.000')
    expect(formatVttTime(93.221)).toBe('00:01:33.221')
    expect(formatVttTime(3725.5)).toBe('01:02:05.500')
  })
})

describe('buildChaptersVtt', () => {
  it('returns an empty string without segments', () => {
    expect(buildChaptersVtt([], 1560)).toBe('')
  })

  it('builds contiguous cues and absorbs a short leading gap (3.2 s)', () => {
    const vtt = buildChaptersVtt(
      [
        { kind: 'Ending', startSeconds: 1460, endSeconds: 1559.9 },
        { kind: 'Opening', startSeconds: 3.221, endSeconds: 93.221 },
      ],
      1559.935
    )
    expect(vtt).toBe(
      [
        'WEBVTT',
        '',
        '00:00:00.000 --> 00:01:33.221',
        'Opening',
        '',
        '00:01:33.221 --> 00:24:20.000',
        'Part A',
        '',
        '00:24:20.000 --> 00:25:59.935',
        'Ending',
        '',
      ].join('\n')
    )
  })

  it('keeps a long leading gap as Part A and a long trailing gap as Part B', () => {
    const vtt = buildChaptersVtt(
      [{ kind: 'Opening', startSeconds: 90, endSeconds: 180 }],
      1440
    )
    expect(vtt).toContain('00:00:00.000 --> 00:01:30.000\nPart A')
    expect(vtt).toContain('00:01:30.000 --> 00:03:00.000\nOpening')
    expect(vtt).toContain('00:03:00.000 --> 00:24:00.000\nPart B')
  })

  it('ignores segments that start after the video ends', () => {
    expect(
      buildChaptersVtt(
        [{ kind: 'Ending', startSeconds: 2000, endSeconds: 2100 }],
        1000
      )
    ).toBe('')
  })
})

describe('buildChaptersVtt: unusable durations', () => {
  const segments = [
    { kind: 'Opening' as const, startSeconds: 3, endSeconds: 93 },
  ]

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
    'returns an empty string for duration %s',
    (duration) => {
      expect(buildChaptersVtt(segments, duration)).toBe('')
    }
  )
})

describe('buildChapterCues', () => {
  it('returns the cues the VTT is built from', () => {
    const cues = buildChapterCues(
      [{ kind: 'Opening', startSeconds: 20, endSeconds: 110 }] as never,
      1440
    )
    expect(cues.map((cue) => cue.title)).toEqual([
      'Part A',
      'Opening',
      'Part B',
    ])
    expect(cues[1]).toEqual({ title: 'Opening', start: 20, end: 110 })
    expect(buildChapterCues([], 1440)).toEqual([])
  })
})

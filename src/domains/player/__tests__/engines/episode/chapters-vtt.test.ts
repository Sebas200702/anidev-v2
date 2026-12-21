import { describe, expect, it } from 'vitest'
import {
  buildChapterCues,
  formatVttTime,
} from '@player/engines/episode/chapters/vtt'

describe('formatVttTime', () => {
  it('formats hours, minutes, seconds and milliseconds', () => {
    expect(formatVttTime(0)).toBe('00:00:00.000')
    expect(formatVttTime(93.221)).toBe('00:01:33.221')
    expect(formatVttTime(3725.5)).toBe('01:02:05.500')
  })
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

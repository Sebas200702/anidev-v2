import {
  buildEpisodeSummary,
  buildDetail,
  buildSections,
  buildHeadline,
  chapterLabel,
  languageTicket,
  qualityTicket,
} from '@player/utils/episode-bar'
import { describe, expect, it } from 'vitest'

describe('episode bar text', () => {
  it('names skippable chapters in English', () => {
    expect(chapterLabel('Opening')).toBe('Opening')
    expect(chapterLabel('Part A')).toBeUndefined()
  })

  it('formats the ticket values', () => {
    expect(languageTicket({ kind: 'sub', language: 'es-419' })).toBe('SUB · ES')
    expect(languageTicket(undefined)).toBe('—')
    expect(qualityTicket('auto')).toBe('AUTO')
    expect(qualityTicket(720)).toBe('720P')
  })

  it('builds the headline', () => {
    expect(buildHeadline(3, 'Un viaje', 'Frieren')).toBe(
      'Frieren · E03 — Un viaje'
    )
  })

  it('prefers state, then the segment jump, then the next episode', () => {
    const base = { status: 'playing', isBuffering: false, height: 1080 }
    expect(buildDetail({ ...base, status: 'paused' })).toBe('Paused')
    expect(buildDetail({ ...base, isBuffering: true })).toBe('Loading… · 1080P')
    expect(
      buildDetail({ ...base, segment: { title: 'Opening', end: 96 } })
    ).toBe('Opening · skip to 01:36')
    expect(buildDetail({ ...base, nextTitle: 'Ep. 4' })).toBe('Next · Ep. 4')
    expect(buildDetail(base)).toBeUndefined()
  })

  it('says an unaired episode has not aired instead of failing', () => {
    const base = { isBuffering: false, height: null, isNotAired: true }
    expect(buildDetail({ ...base, status: 'error' })).toBe('Not aired yet')
  })
})

describe('buildSections', () => {
  const chapters = [
    { title: 'Opening', start: 0, end: 100 },
    { title: 'Part A', start: 100, end: 1000 },
  ]

  it('is a single section without chapters', () => {
    expect(buildSections([], 1000, 10)).toEqual({
      sections: [1],
      skippable: [],
    })
  })

  it('splits by chapter and finds the skippable segment under the playhead', () => {
    const result = buildSections(chapters, 1000, 40)
    expect(result.sections).toEqual([0.1, 0.9])
    expect(result.skippable).toEqual([0])
    expect(result.activeSection).toBe(0)
    expect(result.segment).toEqual(chapters[0])
    expect(buildSections(chapters, 1000, 500).segment).toBeUndefined()
  })
})

describe('buildEpisodeSummary', () => {
  it('reads audio, subtitles, quality and speed', () => {
    expect(
      buildEpisodeSummary({
        option: { kind: 'sub', language: 'es-419' },
        isSubtitleOff: false,
        quality: 1080,
        rate: 1,
      })
    ).toBe('Audio JA / Sub ES / 1080p / 1×')
  })

  it('has no subtitles for a dub, or when they are off, and Auto quality', () => {
    expect(
      buildEpisodeSummary({
        option: { kind: 'dub', language: 'es' },
        isSubtitleOff: false,
        quality: 'auto',
        rate: 1.5,
      })
    ).toBe('Audio ES / Auto / 1.5×')
    expect(
      buildEpisodeSummary({
        option: { kind: 'sub', language: 'en' },
        isSubtitleOff: true,
        quality: 720,
        rate: 1,
      })
    ).toBe('Audio JA / Sub off / 720p / 1×')
  })
})

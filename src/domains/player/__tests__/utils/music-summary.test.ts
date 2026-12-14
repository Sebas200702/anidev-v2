/**
 * Both sides of the music meta line, as the music figures draw them
 * (FIG 01 audio, FIG 03 video).
 *
 * @module domains/player/__tests__/utils/music-summary
 */
import {
  buildMusicItemLine,
  buildMusicSummary,
} from '@player/utils/music-summary'
import { describe, expect, it } from 'vitest'

describe('buildMusicItemLine', () => {
  it('reads theme · artist — song', () => {
    expect(
      buildMusicItemLine({
        themeLabel: 'ED 1',
        artist: 'milet',
        title: 'Anytime Anywhere',
      })
    ).toBe('ED 1 · milet — Anytime Anywhere')
  })

  it('leaves out what it does not know', () => {
    expect(buildMusicItemLine({ title: 'Anytime Anywhere' })).toBe(
      'Anytime Anywhere'
    )
    expect(
      buildMusicItemLine({ themeLabel: 'OP', title: 'Guren no Yumiya' })
    ).toBe('OP · Guren no Yumiya')
  })
})

describe('buildMusicSummary', () => {
  it('reads only what comes next in audio mode', () => {
    expect(
      buildMusicSummary({ mode: 'audio', version: 1, next: 'bliss' })
    ).toBe('Next · bliss')
  })

  it('reads version, quality and what comes next in video mode', () => {
    expect(
      buildMusicSummary({
        mode: 'video',
        resolution: '720p',
        version: 1,
        next: 'bliss',
      })
    ).toBe('v1 · 720p · Next: bliss')
  })

  it('leaves out what it does not know', () => {
    expect(buildMusicSummary({ mode: 'audio' })).toBe('')
    expect(buildMusicSummary({ mode: 'video' })).toBe('')
  })
})

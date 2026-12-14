/**
 * Right side of the music meta line, as the music figures draw it.
 *
 * @module domains/player/__tests__/utils/music-summary
 */
import { buildMusicSummary } from '@player/utils/music-summary'
import { describe, expect, it } from 'vitest'

describe('buildMusicSummary', () => {
  it('reads the theme and what comes next in audio mode', () => {
    expect(
      buildMusicSummary({
        mode: 'audio',
        themeLabel: 'OP',
        animeTitle: '[Oshi no Ko]',
        versions: [1],
        next: 'Ziyoou-vachi — Mephisto',
      })
    ).toBe('OP · [Oshi no Ko] / Next · Ziyoou-vachi — Mephisto')
  })

  it('reads the video quality, the version and what comes next in video mode', () => {
    expect(
      buildMusicSummary({
        mode: 'video',
        resolution: '1080p',
        versions: [1, 2],
        version: 2,
        next: 'Ziyoou-vachi',
      })
    ).toBe('Video · 1080p / v2 / Next · Ziyoou-vachi')
  })

  it('leaves out what it does not know', () => {
    expect(buildMusicSummary({ mode: 'audio', versions: [1] })).toBe('')
    expect(buildMusicSummary({ mode: 'video', versions: [] })).toBe('Video')
  })
})

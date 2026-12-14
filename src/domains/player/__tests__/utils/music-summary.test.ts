/**
 * Right side of the music meta line.
 *
 * @module domains/player/__tests__/utils/music-summary
 */
import { buildMusicSummary } from '@player/utils/music-summary'
import { describe, expect, it } from 'vitest'

describe('buildMusicSummary', () => {
  it('reads the mode, the video quality, the version and the crossfade', () => {
    expect(
      buildMusicSummary({
        mode: 'video',
        resolution: '720p',
        versions: [1, 2],
        version: 2,
        crossfadeSeconds: 4,
      })
    ).toBe('Video / 720p / v2 / Fade 4 s')
  })

  it('leaves out what has no choice', () => {
    expect(
      buildMusicSummary({
        mode: 'audio',
        resolution: '720p',
        versions: [1],
        version: 1,
        crossfadeSeconds: 0,
      })
    ).toBe('Audio')
  })
})

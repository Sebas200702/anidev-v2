/**
 * Unit tests for case D: alternative qualities across sources.
 *
 * @module domains/streaming/__tests__/services/alternative-qualities
 */
import { describe, expect, it } from 'vitest'
import { withAlternativeQualities } from '../../services/streaming/alternatives'

const source = (
  id: number,
  quality: string | null,
  overrides: Record<string, unknown> = {}
) => ({
  id,
  quality,
  audioLanguage: 'ja',
  subtitleType: 'softsub' as const,
  hardsubLanguage: null,
  serverName: `server-${id}`,
  ...overrides,
})

describe('withAlternativeQualities', () => {
  it('lists the other heights of compatible sources, by source id', () => {
    const result = withAlternativeQualities([
      source(1, '1080p'),
      source(2, '720p'),
      source(3, '360'),
    ])
    expect(result[0].alternativeQualities).toEqual([
      { id: 2, height: 720 },
      { id: 3, height: 360 },
    ])
    expect(result[1].alternativeQualities).toEqual([
      { id: 1, height: 1080 },
      { id: 3, height: 360 },
    ])
  })

  it('never mixes audio language, subtitle mode or hardsub language', () => {
    const result = withAlternativeQualities([
      source(1, '1080p'),
      source(2, '720p', { audioLanguage: 'en' }),
      source(3, '480p', { subtitleType: 'hardsub', hardsubLanguage: 'es' }),
    ])
    expect(result.every((item) => !('alternativeQualities' in item))).toBe(true)
  })

  it('skips unlabeled and same-height sources, and never names servers', () => {
    const result = withAlternativeQualities([
      source(1, '720p'),
      source(2, null),
      source(3, '720p'),
      source(4, '480p'),
    ])
    expect(result[0].alternativeQualities).toEqual([{ id: 4, height: 480 }])
    expect(JSON.stringify(result[0].alternativeQualities)).not.toContain(
      'server'
    )
  })
})

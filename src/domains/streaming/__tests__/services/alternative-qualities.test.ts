/**
 * Unit tests for case D: alternative qualities across sources.
 *
 * @module domains/streaming/__tests__/services/alternative-qualities
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
vi.mock('@streaming/services/source-health/service', () => ({}))

const { rankWithAlternatives, withAlternativeQualities } = await import(
  '@streaming/services/streaming/util'
)

const source = (
  id: number,
  quality: string | null,
  overrides: Record<string, unknown> = {}
) => ({
  id: String(id),
  priority: id,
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
      { id: '2', height: 720 },
      { id: '3', height: 360 },
    ])
    expect(result[1].alternativeQualities).toEqual([
      { id: '1', height: 1080 },
      { id: '3', height: 360 },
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
    expect(result[0].alternativeQualities).toEqual([{ id: '4', height: 480 }])
    expect(JSON.stringify(result[0].alternativeQualities)).not.toContain(
      'server'
    )
  })
})

describe('labels and health', () => {
  it('reads frame-rate labels and heights outside the standard ladder', () => {
    const result = withAlternativeQualities([
      source(1, '1080p60'),
      source(2, '540p'),
      source(3, '576'),
      source(4, '900p'),
      source(5, '1920x1080'),
    ])
    expect(result[0].alternativeQualities).toEqual([
      { id: '2', height: 540 },
      { id: '3', height: 576 },
      { id: '4', height: 900 },
    ])
    expect(result[4]).not.toHaveProperty('alternativeQualities')
  })

  it('drops peers with recent failures', () => {
    const failures = new Map([['2', 3]])
    const result = withAlternativeQualities(
      [source(1, '1080p'), source(2, '720p'), source(3, '480p')],
      failures
    )
    expect(result[0].alternativeQualities).toEqual([{ id: '3', height: 480 }])
  })
})

describe('rankWithAlternatives', () => {
  it('ranks by health first, then lists the healthy alternatives', () => {
    const result = rankWithAlternatives(
      [source(1, '1080p'), source(2, '720p')],
      new Map([['1', 1]])
    )
    expect(result.map(({ id }) => id)).toEqual(['2', '1'])
    expect(result[0].alternativeQualities).toBeUndefined()
    expect(result[1].alternativeQualities).toEqual([{ id: '2', height: 720 }])
  })
})

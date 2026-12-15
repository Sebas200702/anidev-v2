/**
 * Tests for {@link mapTimelineBranches}.
 *
 * @module domains/anime/__tests__/mappers/anime-timeline-mapper
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity_id }: { entity_id: number }) =>
    `/media/anime/${entity_id}`,
}))

const { mapTimelineBranches, TIMELINE_MAX_BRANCHES } = await import(
  '@anime/mappers/anime-timeline'
)

const row = (malId: number, overrides: Record<string, unknown> = {}) => ({
  malId,
  title: `Anime ${malId}`,
  titleEnglish: null,
  type: 'TV',
  episodes: 12,
  status: 'Finished Airing',
  year: 2000 + (malId % 20),
  season: 'fall',
  airedFrom: new Date(Date.UTC(2000 + (malId % 20), 9, 1)),
  anchorMalId: 1,
  relationType: 'Side Story',
  members: 1234,
  ...overrides,
})

describe('mapTimelineBranches', () => {
  it('maps relation types to kinds and keeps the anchor', () => {
    const out = mapTimelineBranches(
      [
        row(10, { relationType: 'Spin-off', anchorMalId: 2 }),
        row(11, { relationType: 'Alternative Setting' }),
      ],
      new Set([1, 2])
    )
    expect(out.map((b) => [b.malId, b.kind, b.anchorMalId])).toEqual([
      [10, 'side-story', 2],
      [11, 'alternative', 1],
    ])
    expect(out[0]).toMatchObject({
      href: '/anime/10/anime-10',
      smallImageUrl: '/media/anime/10',
    })
    expect(out[0].members).toBe(1234)
    expect(out[0].members).toBe(1234)
    expect(out[0]).not.toHaveProperty('position')
    expect(out[0]).not.toHaveProperty('isCurrent')
  })

  it('dedupes by malId, first anchor wins', () => {
    const out = mapTimelineBranches(
      [row(10, { anchorMalId: 1 }), row(10, { anchorMalId: 2 })],
      new Set([1, 2])
    )
    expect(out).toHaveLength(1)
    expect(out[0].anchorMalId).toBe(1)
  })

  it('lets a side story beat an alternative of the same title', () => {
    const out = mapTimelineBranches(
      [
        row(10, { relationType: 'Alternative Version', anchorMalId: 1 }),
        row(10, { relationType: 'Side Story', anchorMalId: 2 }),
      ],
      new Set([1, 2])
    )
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ kind: 'side-story', anchorMalId: 2 })
  })

  it('excludes titles already in the chain and unknown relation types', () => {
    const out = mapTimelineBranches(
      [row(2), row(10, { relationType: 'Summary' }), row(11)],
      new Set([1, 2])
    )
    expect(out.map((b) => b.malId)).toEqual([11])
  })

  it('orders by airing date, undated last, then malId', () => {
    const out = mapTimelineBranches(
      [
        row(30, { airedFrom: null, year: null }),
        row(12, { airedFrom: new Date('2010-01-01') }),
        row(11, { airedFrom: new Date('2005-01-01') }),
        row(10, { airedFrom: null, year: null }),
      ],
      new Set([1])
    )
    expect(out.map((b) => b.malId)).toEqual([11, 12, 10, 30])
  })

  it('caps the result', () => {
    const rows = Array.from({ length: 40 }, (_, i) => row(100 + i))
    const out = mapTimelineBranches(rows, new Set([1]))
    expect(TIMELINE_MAX_BRANCHES).toBe(24)
    expect(out).toHaveLength(24)
  })
})

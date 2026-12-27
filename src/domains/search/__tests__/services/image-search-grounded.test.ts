/**
 * Unit tests of S24: nearest-hash cue, entry picking, tolerant
 * parse, combine rules and budget handling.
 *
 * @module domains/search/__tests__/services/image-search-grounded
 */

import type { AnimeDB } from '@anime/types'
import type { NearestPerAnimeRow } from '@search/repositories/image-hash'
import {
  type EntryProviders,
  type EntryResolution,
  resolveEntries,
} from '@search/services/image-search/entry-resolve'
import {
  HASH_CUE_MAX_BONUS,
  HASH_CUE_MAX_DISTANCE,
  hashCueBonus,
  hashCueBonuses,
} from '@search/services/image-search/entry-hash-cue'
import { ENTRY_SCORE_MARGIN } from '@search/services/image-search/entry-score'
import {
  combineGrounded,
  GROUNDED_AGREE_MIN_HASH_LEAD,
  GROUNDED_CONFIDENCE_THRESHOLD,
  GROUNDED_OVERRIDE_CONFIDENCE,
} from '@search/services/image-search/grounded-combine'
import { entryMatchSchema } from '@ai/agents/anime-entry-match/schema'
import { toGroundedVerdict } from '@search/services/image-search/grounded-parse'
import type { GroundedProviders } from '@search/services/image-search/grounded-providers'
import {
  GROUNDED_MIN_REMAINING_MS,
  groundedStep,
  pickGroundedEntries,
} from '@search/services/image-search/grounded-step'
import { GROUNDED_MAX_ENTRIES } from '@search/services/image-search/grounded-types'
import { logger } from '@utils/logger-util'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))

const row = (
  malId: number,
  type = 'TV',
  year = 2017,
  title = `Show ${malId}`
) =>
  ({
    malId,
    title,
    titleEnglish: `${title} EN`,
    type,
    year,
    season: 'fall',
    episodes: 12,
    members: 1000 - malId,
  }) as unknown as AnimeDB

const near = (
  animeId: number,
  src: string,
  p: number,
  d: number
): NearestPerAnimeRow => ({
  animeId,
  mediaId: animeId,
  src,
  phashDistance: p,
  dhashDistance: d,
})

describe('nearest-hash cue', () => {
  it('closer is worth more, capped, and zero beyond the distance cap', () => {
    expect(hashCueBonus(0)).toBe(HASH_CUE_MAX_BONUS)
    expect(hashCueBonus(4)).toBeGreaterThan(hashCueBonus(10))
    expect(hashCueBonus(HASH_CUE_MAX_DISTANCE)).toBe(0)
    expect(hashCueBonus(30)).toBe(0)
    expect(HASH_CUE_MAX_BONUS).toBeLessThanOrEqual(ENTRY_SCORE_MARGIN)
  })

  it('gives no bonus to entries whose nearest image is the same src', () => {
    const bonuses = hashCueBonuses([
      near(1, 'https://x/shared.jpg', 2, 2),
      near(2, 'https://x/shared.jpg', 2, 2),
      near(3, 'https://x/own.jpg', 2, 2),
    ])
    expect(bonuses.get(1)).toBe(0)
    expect(bonuses.get(2)).toBe(0)
    expect(bonuses.get(3)).toBeGreaterThan(0)
  })

  it('moves the ranking of resolveEntries toward the closest entry', async () => {
    const a = row(1, 'TV', 2017, 'Alpha')
    const b = row(2, 'TV', 2018, 'Alpha 2nd Season')
    const providers = (nearest?: EntryProviders['nearestHashes']) =>
      ({
        franchiseComponents: async () => [[1, 2]],
        findAnimeByMalIds: async () => [],
        countCharacterMatches: async () => new Map(),
        nearestHashes: nearest,
      }) as EntryProviders
    const id = {
      titleRomaji: 'Alpha',
      titleEnglish: null,
      titleNative: null,
      seasonOrYear: null,
      confidence: 0.9,
      entryCertainty: 'franchise_only' as const,
    }
    const pairs = [{ phash: 1n, dhash: 2n }]
    const without = await resolveEntries([a, b], id, true, providers(), pairs)
    const withCue = await resolveEntries(
      [a, b],
      id,
      true,
      providers(async () => [near(2, 'b.jpg', 1, 1), near(1, 'a.jpg', 20, 20)]),
      pairs
    )
    expect(without.ranked[0]?.row.malId).toBe(1)
    expect(withCue.ranked[0]?.row.malId).toBe(2)
    expect(withCue.confident).toBe(false)
    expect(without.probableId ?? null).toBeNull()
    expect(withCue.probableId).toBe(2)
  })

  it('survives a failing hash lookup', async () => {
    const a = row(1)
    const b = row(2)
    const res = await resolveEntries(
      [a, b],
      {
        titleRomaji: 'x',
        titleEnglish: null,
        titleNative: null,
        seasonOrYear: null,
        confidence: 0.9,
      },
      true,
      {
        franchiseComponents: async () => [[1, 2]],
        findAnimeByMalIds: async () => [],
        countCharacterMatches: async () => new Map(),
        nearestHashes: async () => {
          throw new Error('db down')
        },
      },
      [{ phash: 1n, dhash: 2n }]
    )
    expect(res.groups[0]).toHaveLength(2)
  })
})

describe('probable entry (S25)', () => {
  const offered = [1, 2, 3]
  const base = resolution([
    [1, 5],
    [2, 4],
    [3, 0],
  ])

  it('stays unset when the grounded choice is just the top entry', () => {
    const out = combineGrounded(
      base,
      { malId: 1, confidence: 0.95, reason: '' },
      offered
    )
    expect(out.probableId ?? null).toBeNull()
  })

  it('is the grounded choice when it is not the top entry and strong', () => {
    const out = combineGrounded(
      base,
      { malId: 2, confidence: GROUNDED_CONFIDENCE_THRESHOLD, reason: '' },
      offered
    )
    expect(out.probableId).toBe(2)
  })

  it('ignores a grounded choice below the threshold', () => {
    const out = combineGrounded(
      base,
      { malId: 2, confidence: 0.69, reason: '' },
      offered
    )
    expect(out.probableId ?? null).toBeNull()
  })

  it('is the entry the nearest-hash cue separates', () => {
    const backed = resolution([
      [1, 5, GROUNDED_AGREE_MIN_HASH_LEAD],
      [2, 4, 0],
    ])
    const out = combineGrounded(
      backed,
      { malId: 1, confidence: 0.95, reason: '' },
      [1, 2]
    )
    expect(out.probableId).toBe(1)
  })
})

describe('grounded entry picking', () => {
  it('offers at most 8 entries, preferring posters, TV/movies, then score', () => {
    const scored = Array.from({ length: 12 }, (_, i) => ({
      row: row(i + 1, i % 3 === 0 ? 'OVA' : 'TV'),
      score: 20 - i,
    }))
    const picked = pickGroundedEntries(scored, (id) => id !== 2)
    expect(picked).toHaveLength(GROUNDED_MAX_ENTRIES)
    expect(picked.map((e) => e.row.malId)).not.toContain(2)
    expect(picked.slice(0, 7).every((e) => e.row.type === 'TV')).toBe(true)
    expect(picked[7]?.row.type).toBe('OVA')
    expect(picked[0]?.row.malId).toBe(3)
  })

  it('keeps entries without a visual when fewer than two have one', () => {
    const scored = [row(1), row(2), row(3)].map((r, i) => ({
      row: r,
      score: 3 - i,
    }))
    expect(pickGroundedEntries(scored, (id) => id === 1)).toHaveLength(3)
  })
})

describe('grounded parse', () => {
  const parse = (json: string) =>
    toGroundedVerdict(entryMatchSchema.parse(JSON.parse(json)))

  it('reads a numeric or string mal_id and clamps confidence', () => {
    expect(parse('{"mal_id":61967,"confidence":0.9,"reason":"x"}')).toEqual({
      malId: 61967,
      confidence: 0.9,
      reason: 'x',
    })
    expect(parse('{"mal_id":"61967","confidence":3}')).toEqual({
      malId: 61967,
      confidence: 1,
      reason: '',
    })
  })

  it('maps none / null / garbage ids to null', () => {
    expect(parse('{"mal_id":"none","confidence":0.8}').malId).toBe(null)
    expect(parse('{"mal_id":null,"confidence":0.2}').malId).toBe(null)
  })
})

const resolution = (
  scores: [number, number, number?][],
  confident = false
): EntryResolution => {
  const ranked = scores.map(([id, score, hashBonus]) => ({
    row: row(id),
    score,
    hashBonus,
  }))
  return {
    confident,
    ranked,
    topGroup: ranked,
    groups: [ranked.map((e) => e.row)],
  }
}

describe('combine rules', () => {
  const offered = [1, 2, 3]
  const base = resolution([
    [1, 5],
    [2, 4],
    [3, 0],
  ])

  it('agreement backed by the nearest-hash cue is confident', () => {
    const backed = resolution([
      [1, 5, GROUNDED_AGREE_MIN_HASH_LEAD],
      [2, 4, 0],
    ])
    const out = combineGrounded(
      backed,
      { malId: 1, confidence: GROUNDED_CONFIDENCE_THRESHOLD, reason: '' },
      [1, 2]
    )
    expect(out.confident).toBe(true)
    expect(out.groups[0]?.[0]?.malId).toBe(1)
  })

  it('agreement without hash evidence stays grouped, best first', () => {
    const out = combineGrounded(
      base,
      { malId: 1, confidence: 0.95, reason: '' },
      offered
    )
    expect(out.confident).toBe(false)
    expect(out.groups[0]?.[0]?.malId).toBe(1)
  })

  it('overrides the score only with high confidence and a close score', () => {
    const high = combineGrounded(
      base,
      { malId: 2, confidence: GROUNDED_OVERRIDE_CONFIDENCE, reason: '' },
      offered
    )
    expect(high.confident).toBe(true)
    expect(high.groups[0]?.[0]?.malId).toBe(2)
    const mid = combineGrounded(
      base,
      { malId: 2, confidence: 0.75, reason: '' },
      offered
    )
    expect(mid.confident).toBe(false)
    expect(mid.groups[0]?.[0]?.malId).toBe(2)
    const far = combineGrounded(
      base,
      { malId: 3, confidence: 0.95, reason: '' },
      offered
    )
    expect(far.confident).toBe(false)
    expect(far.groups[0]?.[0]?.malId).toBe(3)
  })

  it('ignores none, low confidence and ids that were not offered', () => {
    for (const verdict of [
      { malId: null, confidence: 0.9, reason: '' },
      { malId: 2, confidence: 0.69, reason: '' },
      { malId: 99, confidence: 0.99, reason: '' },
      null,
    ]) {
      const out = combineGrounded(base, verdict, offered)
      expect(out).toBe(base)
    }
  })
})

const fakeProviders = (
  over: Partial<GroundedProviders> = {}
): GroundedProviders => ({
  pickVisuals: async (ids) =>
    new Map(
      ids.map((id) => [id, { src: `https://x/${id}.jpg`, mediaType: 'poster' }])
    ),
  mainCharacters: async () => new Map([[1, ['Asta']]]),
  thumbnail: async () => ({ mimeType: 'image/jpeg', base64: 'AA' }),
  ask: async () => ({
    verdict: { malId: 2, confidence: 0.9, reason: 'designs' },
    promptTokens: 1000,
    completionTokens: 20,
  }),
  ...over,
})
const query = { mimeType: 'image/jpeg', base64: 'QQ' }
const budget = (ms: number) => ({ remaining: () => ms, expired: () => false })
const live = new AbortController().signal

describe('grounded step', () => {
  const ambiguous = resolution([
    [1, 5],
    [2, 4],
  ])

  it('asks once with the offered entries and combines the answer', async () => {
    const ask = vi.fn(fakeProviders().ask)
    const out = await groundedStep(
      ambiguous,
      query,
      fakeProviders({ ask }),
      budget(4000),
      live
    )
    expect(ask).toHaveBeenCalledTimes(1)
    expect(out.degraded).toBe(false)
    expect(out.resolution.groups[0]?.[0]?.malId).toBe(2)
  })

  it('logs no model text', async () => {
    vi.mocked(logger.info).mockClear()
    await groundedStep(ambiguous, query, fakeProviders(), budget(4000), live)
    expect(logger.info).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(vi.mocked(logger.info).mock.calls)).not.toContain(
      'designs'
    )
  })

  it('does not call when confident or with a single entry', async () => {
    const ask = vi.fn(fakeProviders().ask)
    const p = fakeProviders({ ask })
    await groundedStep(
      resolution(
        [
          [1, 5],
          [2, 1],
        ],
        true
      ),
      query,
      p,
      budget(4000),
      live
    )
    await groundedStep(resolution([[1, 5]]), query, p, budget(4000), live)
    expect(ask).not.toHaveBeenCalled()
  })

  it('skips the call when the remaining budget is below the floor', async () => {
    const ask = vi.fn(fakeProviders().ask)
    const out = await groundedStep(
      ambiguous,
      query,
      fakeProviders({ ask }),
      budget(GROUNDED_MIN_REMAINING_MS - 1),
      live
    )
    expect(ask).not.toHaveBeenCalled()
    expect(out.resolution).toBe(ambiguous)
    expect(out.degraded).toBe(true)
  })

  it.each([
    [
      'error',
      async () => ({
        verdict: null,
        promptTokens: null,
        completionTokens: null,
        error: 'Vision LLM HTTP 503',
      }),
    ],
    [
      'throw',
      async () => {
        throw new Error('boom')
      },
    ],
    ['unconfigured', async () => null],
  ])('keeps the grouped answer on %s', async (_name, ask) => {
    const out = await groundedStep(
      ambiguous,
      query,
      fakeProviders({ ask: ask as GroundedProviders['ask'] }),
      budget(4000),
      live
    )
    expect(out.resolution).toBe(ambiguous)
    expect(out.degraded).toBe(true)
  })

  it('still asks (metadata only) when thumbnails fail', async () => {
    const ask = vi.fn(fakeProviders().ask)
    await groundedStep(
      ambiguous,
      query,
      fakeProviders({
        ask,
        thumbnail: async () => {
          throw new Error('fetch')
        },
      }),
      budget(4000),
      live
    )
    expect(ask).toHaveBeenCalledTimes(1)
  })
})

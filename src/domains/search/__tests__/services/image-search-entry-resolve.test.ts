/**
 * Unit tests for S23 entry resolution: richer LLM JSON parsing, entry
 * scoring and the exact-entry / grouped-candidates decision.
 *
 * @module domains/search/__tests__/services/image-search-entry-resolve
 */

import type { AnimeDB } from '@anime/types'
import {
  type EntryProviders,
  resolveEntries,
} from '@search/services/image-search/entry-resolve'
import {
  ENTRY_SCORE_MARGIN,
  parsePartNumber,
  parseSeasonNumber,
} from '@search/services/image-search/entry-score'
import { animeIdentificationSchema } from '@ai/agents/anime-identification/schema'
import { parseIdentification } from '@search/services/image-search/vision-llm-parse'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}))

const row = (
  malId: number,
  title: string,
  type: string,
  year: number,
  members = 1000
) =>
  ({
    malId,
    title,
    titleEnglish: null,
    titleJapanese: null,
    type,
    year,
    season: 'fall',
    members,
  }) as unknown as AnimeDB

const BC = row(34572, 'Black Clover', 'TV', 2017, 1_900_000)
const BC2 = row(61967, 'Black Clover 2nd Season', 'TV', 2026, 180_000)
const MOVIE = row(48585, 'Black Clover: Mahou Tei no Ken', 'Movie', 2023)
const OVA = row(33950, 'Black Clover: Jump Festa 2016 Special', 'OVA', 2016)
const OTHER = row(10, 'Other Show', 'TV', 2020)

const franchise = [BC, BC2, MOVIE, OVA]
const providers = (over: Partial<EntryProviders> = {}): EntryProviders => ({
  franchiseComponents: async (ids) => [
    ids.some((i) => franchise.some((r) => r.malId === i))
      ? franchise.map((r) => r.malId).sort((a, b) => a - b)
      : ids,
  ],
  findAnimeByMalIds: async (ids) =>
    [...franchise, OTHER].filter((r) => ids.includes(r.malId)),
  countCharacterMatches: async () => new Map(),
  ...over,
})

const cues = (over: Record<string, unknown> = {}) => ({
  titleRomaji: 'Black Clover',
  titleEnglish: null,
  titleNative: null,
  seasonOrYear: null,
  franchise: 'Black Clover',
  seasonNumber: null,
  part: null,
  entryType: null,
  characters: [] as string[],
  entryCertainty: 'franchise_only' as const,
  confidence: 0.9,
  ...over,
})

const parseAnswer = (json: string) =>
  parseIdentification(animeIdentificationSchema.parse(JSON.parse(json)))

describe('parseIdentification (S23)', () => {
  it('reads every structured field', () => {
    const parsed = parseAnswer(
      JSON.stringify({
        title_romaji: 'Black Clover',
        title_english: 'Black Clover',
        title_native: 'ブラッククローバー',
        franchise: 'Black Clover',
        season_number: 2,
        part: 'Part 1',
        entry_type: 'TV',
        season_or_year: 'Winter 2026',
        characters: ['Asta', 'Yuno'],
        studio: 'Pierrot',
        visual_cues: ['new key visual'],
        entry_certainty: 'exact_entry',
        confidence: 0.92,
      })
    )
    expect(parsed?.identification).toMatchObject({
      franchise: 'Black Clover',
      seasonNumber: 2,
      part: 'Part 1',
      entryType: 'TV',
      seasonOrYear: 'Winter 2026',
      characters: ['Asta', 'Yuno'],
      studio: 'Pierrot',
      visualCues: ['new key visual'],
      entryCertainty: 'exact_entry',
      confidence: 0.92,
    })
    expect(parsed?.candidate?.characterName).toBe('Asta')
    expect(parsed?.confident).toBe(true)
  })

  it('missing fields become null / empty and certainty defaults to franchise_only', () => {
    const parsed = parseAnswer(
      JSON.stringify({ title_romaji: 'X', confidence: 0.8 })
    )
    expect(parsed?.identification).toMatchObject({
      franchise: null,
      seasonNumber: null,
      part: null,
      entryType: null,
      characters: [],
      studio: null,
      visualCues: [],
      entryCertainty: 'franchise_only',
    })
  })

  it('tolerates malformed values without rejecting the payload', () => {
    const parsed = parseAnswer(
      JSON.stringify({
        title_romaji: 'X',
        season_number: 'two',
        characters: 'Asta',
        entry_certainty: 'maybe',
        confidence: 0.5,
      })
    )
    expect(parsed?.identification).toMatchObject({
      seasonNumber: null,
      characters: [],
      entryCertainty: 'franchise_only',
    })
  })
})

describe('title parsing', () => {
  it('reads season and part markers from catalog titles', () => {
    expect(parseSeasonNumber(['Black Clover 2nd Season'])).toBe(2)
    expect(parseSeasonNumber(['Show Season 3'])).toBe(3)
    expect(parseSeasonNumber(['Show Third Season'])).toBe(3)
    expect(parseSeasonNumber(['Black Clover'])).toBeNull()
    expect(parsePartNumber(['Show Part 2'])).toBe(2)
    expect(parsePartNumber(['Show 2nd Cour'])).toBe(2)
    expect(parsePartNumber(['Show'])).toBeNull()
  })
})

describe('resolveEntries (S23)', () => {
  it('(a) names the exact season when cues and certainty agree', async () => {
    const res = await resolveEntries(
      [BC],
      cues({
        entryCertainty: 'exact_entry',
        seasonNumber: 2,
        seasonOrYear: 'Winter 2026',
        entryType: 'TV',
      }),
      true,
      providers()
    )
    expect(res.confident).toBe(true)
    expect(res.groups[0]?.[0]?.malId).toBe(61967)
  })

  it('(b) franchise_only returns the grouped entries, not confident', async () => {
    const res = await resolveEntries([BC], cues(), true, providers())
    expect(res.confident).toBe(false)
    const ids = res.groups.flat().map((r) => r.malId)
    expect(ids).toEqual(expect.arrayContaining([34572, 61967]))
    expect(res.groups).toHaveLength(1)
  })

  it('(c) exact_entry that ties inside the margin is grouped', async () => {
    const twin = row(61968, 'Black Clover 2nd Season Part 2', 'TV', 2026)
    const res = await resolveEntries(
      [BC],
      cues({
        entryCertainty: 'exact_entry',
        seasonNumber: 2,
        seasonOrYear: '2026',
        entryType: 'TV',
      }),
      true,
      providers({
        franchiseComponents: async () => [[34572, 61967, 61968]],
        findAnimeByMalIds: async (ids) =>
          [BC, BC2, twin].filter((r) => ids.includes(r.malId)),
      })
    )
    expect(ENTRY_SCORE_MARGIN).toBeGreaterThan(0)
    expect(res.confident).toBe(false)
    expect(res.groups.flat().map((r) => r.malId)).toContain(61968)
  })

  it('(d) a single-entry franchise is confident as before', async () => {
    const res = await resolveEntries(
      [OTHER],
      cues({ titleRomaji: 'Other Show', franchise: null }),
      true,
      providers()
    )
    expect(res.confident).toBe(true)
    expect(res.groups.flat().map((r) => r.malId)).toEqual([10])
  })

  it('a single entry is never confident when the LLM is not', async () => {
    const res = await resolveEntries([OTHER], cues(), false, providers())
    expect(res.confident).toBe(false)
  })

  it('recognised characters break a tie', async () => {
    const res = await resolveEntries(
      [BC],
      cues({ entryCertainty: 'exact_entry', characters: ['Asta'] }),
      true,
      providers({
        countCharacterMatches: async () => new Map([[61967, 2]]),
      })
    )
    expect(res.groups[0]?.[0]?.malId).toBe(61967)
  })

  it('degrades to the title rows when the franchise lookup fails', async () => {
    const res = await resolveEntries(
      [BC, BC2],
      cues({ entryCertainty: 'exact_entry', seasonNumber: 2 }),
      true,
      providers({
        franchiseComponents: async () => {
          throw new Error('db down')
        },
      })
    )
    expect(
      res.groups
        .flat()
        .map((r) => r.malId)
        .sort()
    ).toEqual([34572, 61967])
    expect(res.groups[0]?.[0]?.malId).toBe(61967)
  })
})

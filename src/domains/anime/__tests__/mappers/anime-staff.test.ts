/**
 * Tests for {@link mapAnimeStaff}.
 *
 * @module domains/anime/__tests__/mappers/anime-staff
 * @remarks
 * Covers person mapping, role splitting into positions, the `['Unknown']` fallback when no join row
 * matches, and profile/image URLs. {@link buildMediaUrl} and `@/config` are mocked. Follows the
 * repo TDD/unit-test layout.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/config', () => ({
  config: { baseUrl: 'https://anidev.test' },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({ entity_id }: { entity_id: number }) => `img:${entity_id}`,
}))

import { mapAnimeStaff } from '@anime/mappers/anime-staff'
import type { AnimeStaffDB, StaffDB } from '@anime/types'

const staff = (over: Partial<StaffDB>): StaffDB =>
  ({ malId: 1, name: 'Masashi Kishimoto', ...over }) as StaffDB

const relation = (over: Partial<AnimeStaffDB>): AnimeStaffDB =>
  ({ staffId: 1, role: 'Director,Producer', ...over }) as AnimeStaffDB

describe('mapAnimeStaff', () => {
  it('maps person fields and URLs', () => {
    const [entry] = mapAnimeStaff({
      staff: [staff({ malId: 5, name: 'Ann' })],
      animeStaff: [relation({ staffId: 5, role: 'Director' })],
    })
    expect(entry.person).toEqual({
      malId: 5,
      name: 'Ann',
      imageUrl: 'img:5',
      url: 'https://anidev.test/staff/5/ann',
    })
  })

  it('splits comma-separated roles into positions', () => {
    const [entry] = mapAnimeStaff({
      staff: [staff({ malId: 1 })],
      animeStaff: [relation({ staffId: 1, role: 'Director,Producer' })],
    })
    expect(entry.positions).toEqual(['Director', 'Producer'])
  })

  it('keeps commas inside parentheses and dedupes positions', () => {
    const [entry] = mapAnimeStaff({
      staff: [staff({ malId: 1 })],
      animeStaff: [
        relation({ staffId: 1, role: 'Key Animation (eps 1, 3), Director' }),
        relation({ staffId: 1, role: 'Director' }),
      ],
    })
    expect(entry.positions).toEqual(['Key Animation (eps 1, 3)', 'Director'])
  })

  it("defaults positions to ['Unknown'] when no join row matches", () => {
    const [entry] = mapAnimeStaff({
      staff: [staff({ malId: 99 })],
      animeStaff: [],
    })
    expect(entry.positions).toEqual(['Unknown'])
  })

  it('merges every join row of the same person', () => {
    const [entry] = mapAnimeStaff({
      staff: [staff({ malId: 1 })],
      animeStaff: [
        relation({ staffId: 1, role: 'Director' }),
        relation({ staffId: 1, role: 'Script, Music' }),
      ],
    })
    expect(entry.positions).toEqual(['Director', 'Script', 'Music'])
  })

  it('drops empty roles and falls back to Unknown when none remain', () => {
    const [first, second] = mapAnimeStaff({
      staff: [staff({ malId: 1 }), staff({ malId: 2 })],
      animeStaff: [
        relation({ staffId: 1, role: 'Director,, ' }),
        relation({ staffId: 2, role: ' , ' }),
      ],
    })
    expect(first.positions).toEqual(['Director'])
    expect(second.positions).toEqual(['Unknown'])
  })

  it('returns an empty array for no staff', () => {
    expect(mapAnimeStaff({ staff: [], animeStaff: [] })).toEqual([])
  })
})

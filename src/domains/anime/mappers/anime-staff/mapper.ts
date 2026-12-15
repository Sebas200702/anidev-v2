/**
 * Maps database staff rows into anime staff API payloads.
 *
 * @module domains/anime/mappers/anime-staff/mapper
 */
import type { AnimeStaff } from '@anime/types'
import { config } from '@/config'
import { buildMediaUrl } from '@media/mappers/media-url'
import { buildPersonHref } from '@people/utils/people-href'
import type { MapAnimeStaffInput } from './types'

/**
 * Maps staff rows and join-table roles into {@link AnimeStaff} payloads.
 *
 * @param input - Staff rows and anime-staff relations
 * @returns One entry per staff person with split position strings
 *
 * @remarks
 * **Role splitting:** every `anime_staff` row of a person is split on `','`,
 * trimmed, stripped of empty strings and merged into `positions`.
 *
 * **Edge case:** When no non-empty role remains for a staff ID, `positions`
 * defaults to `['Unknown']` (should not occur if repos stay in sync).
 *
 * **URLs:** Person profile at `/staff/{malId}/{slug}` (absolute); images via {@link buildMediaUrl}.
 *
 * @see {@link animeStaffService}
 * @see {@link animeStaffSchema}
 */
export const mapAnimeStaff = ({
  staff,
  animeStaff,
}: MapAnimeStaffInput): AnimeStaff[] => {
  const rolesByStaff = new Map<number, string[]>()
  for (const { staffId, role } of animeStaff) {
    const roles = role
      .split(',')
      .map((position) => position.trim())
      .filter(Boolean)
    rolesByStaff.set(staffId, [...(rolesByStaff.get(staffId) ?? []), ...roles])
  }
  const positionsOf = (staffId: number): string[] => {
    const positions = rolesByStaff.get(staffId) ?? []
    return positions.length > 0 ? positions : ['Unknown']
  }

  return staff.map((s) => ({
    person: {
      malId: s.malId,
      name: s.name,
      imageUrl: buildMediaUrl({
        entity: 'staff',
        entity_id: s.malId,
        type: 'poster',
        size: 'small',
        source: 'myanimelist',
      }),
      url: `${config.baseUrl}${buildPersonHref(s)}`,
    },
    positions: positionsOf(s.malId),
  }))
}

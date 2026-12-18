/**
 * Normalization of source cast roles.
 *
 * @module domains/people/mappers/cast-role/mapper
 */
import { CAST_ROLES } from '@people/constants'
import type { CastRole } from '@people/types'

/**
 * Maps a source role (`MAIN`, `Main`, `SUPPORTING`, …) to a {@link CastRole}.
 *
 * @param role - Raw `anime_character.role` / `manga_character.role`
 * @returns The normalized role; unknown or empty values become `Supporting`
 *
 * @example
 * ```ts
 * normalizeCastRole('MAIN') // 'Main'
 * ```
 */
export const normalizeCastRole = (role: string | null): CastRole => {
  const normalized = role?.trim().toLowerCase()
  return (
    CAST_ROLES.find((castRole) => castRole.toLowerCase() === normalized) ??
    'Supporting'
  )
}

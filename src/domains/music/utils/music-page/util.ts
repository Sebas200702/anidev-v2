/**
 * Song page resolver that tells infra failures apart from a missing song.
 *
 * @module domains/music/utils/music-page/util
 */
import {
  type MusicPageResolution,
  resolveMusicPage,
} from '@music/utils/resolve-music-page'
import { InfraError } from '@shared/errors/app-error'
import { parseLegacySlugId } from '@utils/entity-route'

/** Outcome of the song page: the canonical resolution or a degraded source. */
export type SongPageResolution<T> =
  MusicPageResolution<T> | { kind: 'degraded' }

/**
 * Like {@link resolveMusicPage}, but an {@link InfraError} from the loader is
 * `degraded` (the page answers 503) instead of `not-found`.
 *
 * @param input - Raw route params and the song loader; it may throw
 * @remarks Any other loader error (e.g. `MusicNotFoundError`) is a real
 * not-found, as in `resolveAnimePage`. A bare v1 `<Title>_<id>` path always
 * redirects to the canonical URL, even when that is `/music/:id`.
 */
export const resolveSongPage = async <T extends { title: string }>(input: {
  id: string | undefined
  slug?: string
  load: (id: number) => Promise<T | null>
}): Promise<SongPageResolution<T>> => {
  const legacyId =
    input.slug === undefined ? parseLegacySlugId(input.id) : undefined
  let degraded = false
  const resolution = await resolveMusicPage({
    ...input,
    id: legacyId?.toString() ?? input.id,
    load: async (id) => {
      try {
        return await input.load(id)
      } catch (error) {
        degraded = error instanceof InfraError
        return null
      }
    },
  })
  if (degraded) return { kind: 'degraded' }
  return legacyId !== undefined && resolution.kind === 'ok'
    ? { kind: 'redirect', location: resolution.href }
    : resolution
}

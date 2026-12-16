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

/** Outcome of the song page: the canonical resolution or a degraded source. */
export type SongPageResolution<T> =
  | MusicPageResolution<T>
  | { kind: 'degraded' }

/**
 * Like {@link resolveMusicPage}, but an {@link InfraError} from the loader is
 * `degraded` (the page answers 503) instead of `not-found`.
 *
 * @param input - Raw route params and the song loader; it may throw
 * @remarks Any other loader error (e.g. `MusicNotFoundError`) is a real
 * not-found, as in `resolveAnimePage`.
 */
export const resolveSongPage = async <T extends { title: string }>(input: {
  id: string | undefined
  slug?: string
  load: (id: number) => Promise<T | null>
}): Promise<SongPageResolution<T>> => {
  let degraded = false
  const resolution = await resolveMusicPage({
    ...input,
    load: async (id) => {
      try {
        return await input.load(id)
      } catch (error) {
        degraded = error instanceof InfraError
        return null
      }
    },
  })
  return degraded ? { kind: 'degraded' } : resolution
}

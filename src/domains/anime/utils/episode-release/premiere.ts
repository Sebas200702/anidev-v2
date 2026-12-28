/**
 * The premiere the anime detail page draws in its hero.
 *
 * @module domains/anime/utils/episode-release/premiere
 */
import type { EpisodeRelease } from './types'
import { resolvePremiere } from './util'

/**
 * @param facts - Status and premiere date of the anime record
 * @param episodes - Listed episodes; their episode 1 row wins over the record
 * @returns The release of episode 1, or `null` when nothing holds it back
 */
export const resolveHeroPremiere = (
  { status, airedFrom }: { status: string | null; airedFrom?: string | null },
  episodes?:
    | readonly {
        number: number
        release?: EpisodeRelease | null
      }[]
    | null
): EpisodeRelease | null => {
  const first = episodes?.find(({ number }) => number === 1)
  if (first) return first.release ?? null
  return resolvePremiere({
    status,
    airedFrom: airedFrom?.slice(0, 10) ?? null,
    airedTo: null,
    broadcastDay: null,
    broadcastTime: null,
  })
}

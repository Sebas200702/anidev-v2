/**
 * "Taste" mixes: clusters of the user's top artists and genres.
 *
 * @module domains/user/services/for-you/mixes/taste
 */
import { systemPlaylistTracksRepository as catalog } from '@music/repositories/system-playlist-tracks'
import {
  FOR_YOU_TRACK_LIMIT,
  MIX_MIN_TRACKS,
  TASTE_FACET_FETCH,
  TASTE_MAX_OVERLAP,
  TASTE_MIX_LIMIT,
  TASTE_SEED_CANDIDATES,
} from '@user/services/for-you/constants'
import type { MixContext, RawMix } from '@user/services/for-you/types'

type Candidate = { type: 'artist' | 'genre'; id: number }

/** Ranked artists and genres interleaved (artist 1, genre 1, artist 2, ...). */
const candidatesOf = ({ profile }: MixContext): Candidate[] => {
  const artists = profile.artistIds.slice(0, TASTE_SEED_CANDIDATES)
  const genres = profile.genreIds.slice(0, TASTE_SEED_CANDIDATES)
  const merged: Candidate[] = []
  for (let index = 0; index < TASTE_SEED_CANDIDATES; index++) {
    const artist = artists[index]
    const genre = genres[index]
    if (artist !== undefined) merged.push({ type: 'artist', id: artist })
    if (genre !== undefined) merged.push({ type: 'genre', id: genre })
  }
  return merged
}

const fetchTracks = (candidate: Candidate) =>
  candidate.type === 'artist'
    ? catalog.findTracksByArtist(candidate.id, TASTE_FACET_FETCH)
    : catalog.findTracksByGenre(candidate.id, TASTE_FACET_FETCH)

/**
 * `taste:<artist|genre>:<id>`: the seed's tracks, the user's own first. Seeds
 * are taken greedily; one sharing more than {@link TASTE_MAX_OVERLAP} of its
 * tracks with the mixes already picked is skipped, and a kept mix drops the
 * tracks an earlier one covers, so clusters stay distinct.
 */
export const buildTasteMixes = async (ctx: MixContext): Promise<RawMix[]> => {
  const candidates = candidatesOf(ctx)
  const fetched = await Promise.all(candidates.map(fetchTracks))
  const covered = new Set<number>()
  const mixes: RawMix[] = []
  candidates.forEach((candidate, index) => {
    if (mixes.length >= TASTE_MIX_LIMIT) return
    const tracks = fetched[index] ?? []
    if (tracks.length === 0) return
    const fresh = tracks.filter((id) => !covered.has(id))
    if (tracks.length - fresh.length > tracks.length * TASTE_MAX_OVERLAP) return
    if (fresh.length < MIX_MIN_TRACKS) return
    const own = fresh.filter((id) => ctx.playedAll.has(id))
    const rest = fresh.filter((id) => !ctx.playedAll.has(id))
    const trackIds = [...own, ...rest].slice(0, FOR_YOU_TRACK_LIMIT)
    for (const id of trackIds) covered.add(id)
    mixes.push({
      key: `taste:${candidate.type}:${candidate.id}`,
      kind: 'taste',
      seed: candidate,
      trackIds,
    })
  })
  return mixes
}

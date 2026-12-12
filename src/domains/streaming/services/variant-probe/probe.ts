/**
 * HEAD probe of predicted sibling variants.
 *
 * @module domains/streaming/services/variant-probe/probe
 */
import type { SiblingCandidate } from '../../playlist/quality/types'
import { PLAYLIST_CONTENT_TYPE } from './constants'
import type { HeadFetch } from './types'

const isLivePlaylist = async (
  url: string,
  headFetch: HeadFetch
): Promise<boolean> => {
  try {
    const response = await headFetch(url)
    const type = response.headers.get('content-type') ?? ''
    return response.status === 200 && PLAYLIST_CONTENT_TYPE.test(type)
  } catch {
    return false
  }
}

/**
 * Probes candidate sibling playlists in parallel.
 *
 * @remarks A candidate counts as alive only on `200` with an `mpegurl`
 * content type. Any error or timeout just means "not alive".
 *
 * @param candidates - Predicted siblings (at most 4)
 * @param headFetch - HEAD transport
 * @returns The live siblings, in candidate order
 */
export const probeSiblings = async (
  candidates: readonly SiblingCandidate[],
  headFetch: HeadFetch
): Promise<SiblingCandidate[]> => {
  const alive = await Promise.all(
    candidates.map(({ url }) => isLivePlaylist(url, headFetch))
  )
  return candidates.filter((_candidate, index) => alive[index])
}

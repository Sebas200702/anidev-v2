/**
 * Browser client for the episode skip-times endpoint.
 *
 * @module anime/components/videojs-episode-player/skip-times-client
 */
import type { SkipSegment } from '@anime/services/skip-times/skip-times-types'

interface SkipTimesEnvelope {
  readonly data?: { readonly segments?: readonly SkipSegment[] }
}

/**
 * Fetches the skip segments matching a video of `durationSeconds`.
 * Never throws: any failure yields no segments (no skip button).
 */
export const fetchSkipSegments = async (
  malId: number,
  episodeNumber: number,
  durationSeconds: number,
  signal?: AbortSignal
): Promise<readonly SkipSegment[]> => {
  try {
    const query = new URLSearchParams({ duration: String(durationSeconds) })
    const response = await fetch(
      `/api/anime/${malId}/episodes/${episodeNumber}/skip-times?${query}`,
      { signal }
    )
    if (!response.ok) return []
    const body = (await response.json()) as SkipTimesEnvelope
    return body.data?.segments ?? []
  } catch {
    return []
  }
}

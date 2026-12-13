/**
 * Client of `GET /api/music/:id/preview`.
 *
 * @module domains/player/services/preview/client
 */

/**
 * URL of the best preview of a track.
 *
 * @returns `undefined` when the track has none or the request fails
 */
export const fetchPreviewUrl = async (
  musicId: number,
  signal?: AbortSignal
): Promise<string | undefined> => {
  try {
    const response = await fetch(`/api/music/${musicId}/preview`, { signal })
    if (!response.ok) return undefined
    const body = (await response.json()) as {
      data?: { previews?: Array<{ previewUrl?: unknown }> }
    }
    const url = body.data?.previews?.find(
      (entry) => typeof entry.previewUrl === 'string'
    )?.previewUrl
    return typeof url === 'string' ? url : undefined
  } catch {
    return undefined
  }
}

/** Reports a preview play (`source: 'preview'`); failures are ignored. */
export const logPreviewPlay = (musicId: number): void => {
  fetch(`/api/music/${musicId}/play`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source: 'preview' }),
    keepalive: true,
  }).catch(() => {})
}

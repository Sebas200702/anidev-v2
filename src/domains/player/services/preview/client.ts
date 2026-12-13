/**
 * Play logging of the preview slot.
 *
 * @module domains/player/services/preview/client
 */

/** Reports a preview play (`source: 'preview'`); failures are ignored. */
export const logPreviewPlay = (musicId: number): void => {
  fetch(`/api/music/${musicId}/play`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ source: 'preview' }),
    keepalive: true,
  }).catch(() => {})
}

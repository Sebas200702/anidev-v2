/**
 * What the TV tells the other devices of the network it is playing.
 *
 * @module domains/player/components/cast-tv/status
 */

export interface StatusMetadata {
  title?: string
  seriesTitle?: string
  episode?: number
  artist?: string
}

export const statusTextOf = (
  metadata: StatusMetadata | undefined
): string | undefined => {
  if (!metadata) return undefined
  const { seriesTitle, episode, title, artist } = metadata
  const number = episode === undefined ? undefined : `E${episode}`
  const parts = [seriesTitle, number, title, artist].filter(Boolean)
  return parts.length ? parts.join(' · ') : undefined
}

/**
 * Chooses the playback URL a source is handed to the player.
 *
 * @module domains/streaming/services/streaming/playback-url
 * @remarks
 * HLS and other formats keep the direct signed URL. A progressive mp4 gets the
 * cacheable `full` URL once the edge is warm; until then the viewer streams
 * from origin through the direct URL while a background warm fills the edge.
 */
import { mintStreamUrl } from '@streaming/signing'
import { edgeWarmService } from '@streaming/services/edge-warm'
import { mintFullStreamUrl } from './full-variant'

/**
 * @param row - Source id and container format
 * @returns Origin-relative signed path for the player
 */
export const mintPlaybackUrl = async (row: {
  id: string
  format: string
}): Promise<string> => {
  const direct = mintStreamUrl(row.id)
  if (row.format !== 'mp4') return direct
  const full = mintFullStreamUrl(row.id)
  if (await edgeWarmService.isWarm(row.id, full.expiry)) return full.path
  edgeWarmService.startWarm({
    sourceId: row.id,
    expiry: full.expiry,
    path: full.path,
  })
  return direct
}

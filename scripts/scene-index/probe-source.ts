/**
 * Resolves the exact source and rendition a browser probe played (S28 T41).
 *
 * @module scripts/scene-index/probe-source
 */
import { APP_URL } from './config'
import { fetchBytes, loadPlaylist } from './hls'
import type { Playlist } from './playlist'
import { pickVariant } from './playlist'
import { getJson } from './resolve-source'

interface PlaybackSource {
  id: string
  format: string
  url: string
}

/** Variant URL of the master whose height is `height` (else the lowest, like the indexer). */
export const variantUrl = (
  master: string,
  base: string,
  height: number | null
): { url: string; height: number | null } => {
  const lines = master.split('\n')
  for (const [i, line] of lines.entries()) {
    const m = /^#EXT-X-STREAM-INF:.*RESOLUTION=\d+x(\d+)/.exec(line)
    const next = lines[i + 1]?.trim()
    if (m && next && height !== null && Number(m[1]) === height)
      return { url: new URL(next, base).href, height }
  }
  const low = pickVariant(master, base)
  return { url: low?.url ?? base, height: low?.height ?? null }
}

/** The media playlist of source `sourceId` at the browser's rendition height. */
export const resolveProbeSource = async (
  malId: number,
  episode: number,
  sourceId: string,
  height: number | null
): Promise<{ playlist: Playlist; url: string; height: number | null }> => {
  const body = await getJson<{
    data: { playback: { sub: PlaybackSource[]; dub: PlaybackSource[] } }
  }>(`/api/anime/${malId}/episodes/${episode}/playback`)
  const all = [...body.data.playback.sub, ...body.data.playback.dub]
  const src = all.find((s) => s.id === sourceId && s.format === 'hls')
  if (!src) throw new Error(`source ${sourceId} is not offered any more`)
  const masterUrl = `${APP_URL}${src.url}`
  const master = new TextDecoder().decode(await fetchBytes(masterUrl))
  const v = variantUrl(master, masterUrl, height)
  const playlist = await loadPlaylist(v.url)
  if (playlist.encrypted) throw new Error('encrypted playlist')
  return { playlist, url: v.url, height: v.height }
}

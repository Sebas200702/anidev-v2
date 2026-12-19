/**
 * Signed subtitle tracks of an episode, each bound to its source.
 *
 * @module domains/streaming/services/streaming/subtitles
 */
import { normalizeSubtitleLanguage } from '@streaming/languages'
import type { EpisodeSubtitleRow } from '@streaming/repositories/episode-source'
import { mintSubtitleUrl } from '@streaming/signing'
import type {
  EpisodePlaybackSource,
  EpisodePlaybackSubtitle,
} from '@streaming/types/streaming-types'

/**
 * One track per source and language, in the scraper's order.
 *
 * @param sources - Playable sources; a track is signed with the source of its
 * provider (its headers fetch it), else with the primary
 * @param primarySourceId - First playable source; none means no tracks
 * @param rows - Cached subtitle tracks
 * @remarks Subtitles from another server drift against the video, so tracks
 * of different providers in one language are all kept and the player picks
 * the playing source's. Tracks cached without a provider share one key, as
 * before (one per language).
 */
export const mintEpisodeSubtitles = (
  sources: readonly Pick<EpisodePlaybackSource, 'id' | 'provider'>[],
  primarySourceId: string | undefined,
  rows: readonly EpisodeSubtitleRow[]
): EpisodePlaybackSubtitle[] => {
  if (primarySourceId === undefined) return []
  const sourceOf = new Map<string, string>()
  for (const { id, provider } of sources)
    if (!sourceOf.has(provider)) sourceOf.set(provider, id)
  const seen = new Set<string>()
  const subtitles: EpisodePlaybackSubtitle[] = []
  for (const row of rows) {
    const normalized = normalizeSubtitleLanguage(row.language)
    if (!normalized) continue
    const { code, label } = normalized
    const key = `${row.provider ?? ''}\0${code}`
    if (seen.has(key)) continue
    seen.add(key)
    const signer =
      (row.provider && sourceOf.get(row.provider)) || primarySourceId
    subtitles.push({
      id: row.id,
      ...(row.provider ? { provider: row.provider } : {}),
      language: code,
      label,
      url: mintSubtitleUrl(signer, row.src),
    })
  }
  return subtitles
}

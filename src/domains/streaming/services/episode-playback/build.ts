/**
 * Builds the cached playback entry from a scraper resolve.
 *
 * @module domains/streaming/services/episode-playback/build
 */
import type { CachedEpisodePlayback } from '@streaming/cache/episode-playback'
import type {
  ScrapedSource,
  ScrapedSubtitle,
} from '@streaming/schemas/provider-resolve'
import { buildSourceRef } from '@streaming/source-ref'
import type { SourceRefreshTarget } from '@streaming/services/source-refresh'

/** What one resolve answer carries. */
export interface ResolvedPlayback {
  sources: ScrapedSource[]
  subtitles: ScrapedSubtitle[]
  complete: boolean
}

/**
 * Assigns each source its ref and orders them like the old table did
 * (`priority ASC`, then ref for a stable tiebreak). Sources whose provider is
 * not URL-safe are skipped, and when two share `(provider, audio)` the lowest
 * priority number wins — the same dedupe the scraper applies.
 *
 * @param now - Epoch ms stamped into `storedAt`; injectable for tests
 */
export const buildEpisodePlayback = (
  target: SourceRefreshTarget,
  resolved: ResolvedPlayback,
  now = Date.now()
): CachedEpisodePlayback => {
  const byRef = new Map<string, CachedEpisodePlayback['sources'][number]>()
  for (const source of resolved.sources) {
    const ref = buildSourceRef(target.episodeId, source.provider, source.audio)
    if (!ref) continue
    const existing = byRef.get(ref)
    if (existing && existing.priority <= source.priority) continue
    byRef.set(ref, { ref, ...source })
  }
  const sources = [...byRef.values()].sort(
    (a, b) => a.priority - b.priority || a.ref.localeCompare(b.ref)
  )
  return {
    episodeId: target.episodeId,
    malId: target.malId,
    episodeNumber: target.episodeNumber,
    complete: resolved.complete,
    storedAt: now,
    sources,
    subtitles: [...resolved.subtitles],
  }
}

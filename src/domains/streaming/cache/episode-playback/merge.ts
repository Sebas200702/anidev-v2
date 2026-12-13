/**
 * Merging a partial resolve into a complete cached entry.
 *
 * @module domains/streaming/cache/episode-playback/merge
 */
import type { CachedEpisodePlayback } from './types'

/**
 * Unions a partial answer into the complete entry already cached.
 *
 * @remarks
 * A forced refresh answers in `first` mode, so its snapshot only holds the
 * fastest providers. Replacing the entry with it would drop sources whose
 * refs players already hold. Sources are united by ref and the new link wins
 * (that is the point of the refresh); the entry stays complete and keeps its
 * original `storedAt`.
 */
export const mergePartialIntoComplete = (
  existing: CachedEpisodePlayback,
  partial: CachedEpisodePlayback
): CachedEpisodePlayback => {
  const byRef = new Map(existing.sources.map((source) => [source.ref, source]))
  for (const source of partial.sources) byRef.set(source.ref, source)
  const subtitles = new Map(
    [...existing.subtitles, ...partial.subtitles].map((track) => [
      `${track.language}\0${track.src}`,
      track,
    ])
  )
  return {
    ...partial,
    complete: true,
    storedAt: existing.storedAt,
    sources: [...byRef.values()].sort(
      (a, b) => a.priority - b.priority || a.ref.localeCompare(b.ref)
    ),
    subtitles: [...subtitles.values()],
  }
}

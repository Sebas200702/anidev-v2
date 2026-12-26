/**
 * Leaves out the titles whose next episode has not aired.
 *
 * @module domains/user/services/continue/aired
 */
import { loadReleaseContexts } from '@anime/services/anime-episodes/release-context'
import { isReleased, resolveEpisodeRelease } from '@anime/utils/episode-release'
import type { ContinueAnimeRow } from '@user/types'

/**
 * A finished episode with an unreleased next one counts as the last one: the
 * title comes back on its own once that episode airs.
 */
export const keepAired = async (
  rows: ContinueAnimeRow[]
): Promise<ContinueAnimeRow[]> => {
  const waiting = rows.filter(
    ({ finished, nextEpisodeNumber }) => finished && nextEpisodeNumber !== null
  )
  if (waiting.length === 0) return rows
  const contexts = await loadReleaseContexts(
    waiting.map(({ animeId }) => animeId)
  )
  const now = Date.now()
  return rows.filter((row) => {
    const context = contexts.get(row.animeId)
    if (!context || !row.finished || row.nextEpisodeNumber === null) return true
    const release = resolveEpisodeRelease(context.facts, context.dated, {
      number: row.nextEpisodeNumber,
      aired: row.nextEpisodeAired ?? null,
    })
    return isReleased(release, now)
  })
}

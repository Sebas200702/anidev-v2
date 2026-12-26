/**
 * What dates the episodes of one anime, as of today in Japan.
 *
 * @module domains/anime/services/anime-episodes/release-context
 */
import { animeEpisodesRepository } from '@anime/repositories/anime-episodes'
import { jstDateOf } from '@anime/utils/calendar-time'

export const loadReleaseContext = (malId: number) =>
  animeEpisodesRepository.getReleaseContext(malId, jstDateOf(Date.now()))

/** The same for several anime at once. */
export const loadReleaseContexts = (malIds: readonly number[]) =>
  animeEpisodesRepository.getReleaseContexts(malIds, jstDateOf(Date.now()))

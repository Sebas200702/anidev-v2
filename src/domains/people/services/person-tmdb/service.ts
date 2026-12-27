/**
 * TMDB metadata for the staff and artist pages, and nothing else.
 *
 * @module domains/people/services/person-tmdb/service
 * @remarks
 * Never cached: a copy in Dragonfly could outlive the 180 days. Never call it
 * from an API route, a search index or an AI tool.
 */
import { personTmdbRepository } from '@people/repositories/person-tmdb'
import type { TmdbPerson } from '@people/types'
import { logger } from '@utils/logger-util'

/** Reads the TMDB row of a person for the page being rendered. */
export const personTmdbService = {
  /** @returns The row, or `null` when absent, expired or unreadable */
  async getForPage(staffId: number): Promise<TmdbPerson | null> {
    try {
      return await personTmdbRepository.getFresh(staffId)
    } catch (error) {
      logger.warn({ err: error, staffId }, 'tmdb metadata unavailable')
      return null
    }
  },
}

/**
 * Imports a public MyAnimeList or AniList list into the user's list.
 *
 * @module domains/user/services/list-import/service
 */
import type { z } from 'zod'
import { env } from '@config/env'
import { MAX_IMPORT_ENTRIES } from '@user/constants'
import { listImportProviderNotConfigured } from '@user/errors'
import type { listImportSummarySchema } from '@user/schemas/list-import-schema'
import { catalogIdsRepository } from '@user/repositories/catalog-ids'
import { importListRepository } from '@user/repositories/list-import'
import { fetchAniListList } from './anilist-client'
import { fetchMalList } from './mal-client'
import type {
  ImportedList,
  ImportedListEntry,
  ListImportProvider,
} from './types'

/** Who to import from: a provider and the public username on it. */
export interface ListImportRequest {
  /** External list provider. */
  provider: ListImportProvider
  /** Public username on that provider (already validated by the route). */
  username: string
}

/**
 * What the caller gets back; see the list import spec.
 *
 * @remarks `created + updated + skipped + unmatched === fetched`, so
 * duplicates collapsed on the way in count as `skipped` too.
 */
export type ListImportSummary = z.infer<typeof listImportSummarySchema>

type MatchableEntry = ImportedListEntry & { malId: number }

const fetchProviderList = ({
  provider,
  username,
}: ListImportRequest): Promise<ImportedList> => {
  if (provider === 'anilist') {
    return fetchAniListList(username, MAX_IMPORT_ENTRIES)
  }
  // Checked before any network call so a misconfigured deploy never reaches MAL.
  if (!env.MAL_CLIENT_ID) throw listImportProviderNotConfigured('mal')
  return fetchMalList(username, env.MAL_CLIENT_ID, MAX_IMPORT_ENTRIES)
}

/** Keeps the most recently updated entry per MAL id. */
const dedupeNewest = (entries: MatchableEntry[]): MatchableEntry[] => {
  const newest = new Map<number, MatchableEntry>()
  for (const entry of entries) {
    const current = newest.get(entry.malId)
    if (!current || entry.updatedAt > current.updatedAt) {
      newest.set(entry.malId, entry)
    }
  }
  return [...newest.values()]
}

export const listImportService = {
  /**
   * Fetches the provider list and upserts the entries that exist in the catalog.
   *
   * @param userId - Owner of the destination list
   * @param request - Provider and public username
   * @returns Counts of what was fetched, written, skipped (older than stored or duplicated) and unmatched
   * @throws {DomainError} `PROVIDER_NOT_CONFIGURED` (MAL without client id) or `IMPORT_USER_NOT_FOUND`
   * @throws {InfraError} `EXTERNAL_API_ERROR` (provider down) or `DB_ERROR`
   */
  async importList(
    userId: string,
    request: ListImportRequest
  ): Promise<ListImportSummary> {
    const { entries, truncated } = await fetchProviderList(request)
    const withMalId = entries.filter(
      (entry): entry is MatchableEntry => entry.malId !== null
    )
    const unique = dedupeNewest(withMalId)
    const { animes: missing } = await catalogIdsRepository.findMissing({
      animes: unique.map((entry) => entry.malId),
    })
    const missingIds = new Set(missing)
    const matched = unique.filter((entry) => !missingIds.has(entry.malId))

    const { created, updated } = matched.length
      ? await importListRepository.importListEntries(
          userId,
          matched.map(({ malId, ...row }) => ({ animeId: malId, ...row }))
        )
      : { created: 0, updated: 0 }

    const unmatched = entries.length - withMalId.length + missingIds.size

    return {
      provider: request.provider,
      username: request.username,
      fetched: entries.length,
      created,
      updated,
      // Everything not written or unmatched: older than stored, or a duplicate.
      skipped: entries.length - unmatched - created - updated,
      unmatched,
      truncated,
    }
  },
}

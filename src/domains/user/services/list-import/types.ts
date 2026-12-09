/**
 * Types shared by the list import providers and service.
 *
 * @module domains/user/services/list-import/types
 */
import type { LIST_IMPORT_PROVIDERS } from '@user/constants'
import type { UserListStatus } from '@user/schemas/user-list-schema'

/** External list provider. */
export type ListImportProvider = (typeof LIST_IMPORT_PROVIDERS)[number]

/** One provider list entry, normalized to AniDev's list model. */
export interface ImportedListEntry {
  /** MAL id of the anime; `null` when the provider has no MAL mapping. */
  malId: number | null
  status: UserListStatus
  /** Score on a 1–10 scale; `null` when the user did not score it. */
  score: number | null
  episodesWatched: number | null
  /** When the user last changed the entry on the provider. */
  updatedAt: Date
}

/** A provider list, capped to the most recently updated entries. */
export interface ImportedList {
  entries: ImportedListEntry[]
  /** Whether entries beyond the cap were dropped. */
  truncated: boolean
}

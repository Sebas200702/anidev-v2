/**
 * External ids of an entity and how their pages are addressed.
 *
 * @module domains/people/utils/external-id-links/types
 */

/** One id of an entity in an external catalog. */
export type ExternalIdRow = { source: string; value: string }

/** The pages that list external ids. */
export type LinkedEntity =
  'staff' | 'character' | 'artist' | 'studio' | 'magazine'

/** One source: its name, the only id format accepted and the URL of an id. */
export interface IdSource {
  site: string
  format: RegExp
  url: Partial<Record<LinkedEntity, (id: string) => string>>
}

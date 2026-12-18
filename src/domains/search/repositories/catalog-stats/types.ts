/**
 * Types of the catalog stats repository.
 *
 * @module domains/search/repositories/catalog-stats/types
 */

/** Catalogs whose size the About page shows. */
export type CatalogStatKind = 'anime' | 'manga' | 'music' | 'character'

/** Row count per catalog. */
export type CatalogCounts = Record<CatalogStatKind, number>

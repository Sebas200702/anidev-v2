/**
 * Types of the catalog id existence repository.
 *
 * @module domains/user/repositories/catalog-ids/types
 */

/** Id lists to check, per catalog table. */
export interface CatalogIdLists {
  genres?: number[]
  studios?: number[]
  animes?: number[]
  mangas?: number[]
  /** Song ids: music has no MAL id. */
  music?: number[]
}

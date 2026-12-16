/**
 * Types of the anime-franchise repository (S19).
 *
 * @module domains/search/repositories/anime-franchise/types
 */

/** A seed anime and another seed it reaches through franchise relations. */
export type FranchiseLink = { seed: number; reached: number }

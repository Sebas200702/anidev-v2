/**
 * Data access for the "continue where you left off" list.
 *
 * @module domains/user/repositories/continue/repository
 * @remarks
 * Anime: the latest row per anime (`DISTINCT ON`). When that latest episode
 * is finished (completed, or at {@link FINISHED_PERCENT} % of its duration,
 * 100 % included) the next episode is offered in its place; an anime whose
 * finished episode has no next one leaves the list.
 * Manga: one row per manga. A chapter finished (last page, or
 * {@link FINISHED_PERCENT} % of its pages) hands over to the next readable
 * chapter of the same language (stored ids only); without one the manga leaves
 * the list.
 * Both apply the parental `safe` floor unless `includeAdult` is set (the same
 * predicates the catalog lists use). The floor only hides: progress rows are
 * never deleted, so lifting the filter lists those titles again.
 * A title the user removed stays off until it has newer progress.
 */
import { findAnime } from './anime'
import { dismiss, findDismissed, restore } from './dismissal'
import { findManga } from './manga'

export const continueRepository = {
  findAnime,
  findManga,
  dismiss,
  restore,
  findDismissed,
}

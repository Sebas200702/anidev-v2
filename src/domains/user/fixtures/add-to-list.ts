/**
 * Bootstrap fixture for the {@link AddToList} component.
 *
 * @module domains/user/fixtures/add-to-list
 * @remarks
 * Typed as the component props so a contract change fails the build. Used by
 * the showcase only — never by a component.
 */
import type { AddToListProps } from '@user/components/add-to-list'

/** A signed-in viewer who is watching the anime. */
export const addToListFixture: AddToListProps = {
  malId: 52991,
  isAuthenticated: true,
  entry: { status: 'watching', isFavorite: false, score: null },
}

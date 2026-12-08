/**
 * Presentational components of the user domain.
 *
 * @module domains/user/components
 * @remarks
 * Components receive the session-scoped data as props from the page route;
 * none of them fetches. Interactive ones ship a plain co-located script.
 */

export { AddToList } from './add-to-list'
export type { AddToListEntry, AddToListProps } from './add-to-list'
export { TrackProgress } from './track-progress'
export type { TrackProgressProps } from './track-progress'

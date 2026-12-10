/**
 * Automatic source fallback state for the episode player.
 *
 * @module anime/components/videojs-episode-player/source-fallback
 * @remarks
 * Stored provider links expire, so the highest-priority source can fail while
 * the others still play. When the active source raises a fatal media error,
 * the player moves to the next source of the same audio group that has not
 * failed yet; once every source failed the group is marked exhausted so the
 * page can say so. A manual pick always wins and retries that source. Pure
 * state: the hook in `use-source-fallback.ts` wires it to React.
 */

/** Fallback state for one audio group. */
export interface SourceFallbackState {
  /** Source chosen by hand or by the fallback; `null` = highest priority. */
  selectedId: number | null
  /** Sources that raised a fatal error, in failure order. */
  failedIds: readonly number[]
  /** `true` once every available source failed. */
  isExhausted: boolean
}

export type SourceFallbackAction =
  | { type: 'select'; id: number }
  | { type: 'fail'; failedId: number; available: readonly number[] }
  | { type: 'reset' }

export const INITIAL_SOURCE_FALLBACK_STATE: SourceFallbackState = {
  selectedId: null,
  failedIds: [],
  isExhausted: false,
}

/**
 * Source id the player should load.
 *
 * @param state - Current fallback state
 * @param available - Source ids of the active audio group, priority order
 * @returns The selected id while it is still offered, else the first one;
 * `null` when the group has no sources
 */
export const resolveActiveSourceId = (
  state: SourceFallbackState,
  available: readonly number[]
): number | null => {
  const { selectedId } = state
  if (selectedId !== null && available.includes(selectedId)) return selectedId
  return available[0] ?? null
}

const failSource = (
  state: SourceFallbackState,
  failedId: number,
  available: readonly number[]
): SourceFallbackState => {
  if (state.failedIds.includes(failedId)) return state
  const failedIds = [...state.failedIds, failedId]
  const nextId = available.find((id) => !failedIds.includes(id))
  if (nextId === undefined) return { ...state, failedIds, isExhausted: true }
  return { selectedId: nextId, failedIds, isExhausted: false }
}

/**
 * Applies one player event to the fallback state.
 *
 * @example
 * ```ts
 * sourceFallbackReducer(INITIAL_SOURCE_FALLBACK_STATE, {
 *   type: 'fail',
 *   failedId: 10,
 *   available: [10, 40],
 * }) // → { selectedId: 40, failedIds: [10], isExhausted: false }
 * ```
 */
export const sourceFallbackReducer = (
  state: SourceFallbackState,
  action: SourceFallbackAction
): SourceFallbackState => {
  switch (action.type) {
    case 'select':
      return {
        selectedId: action.id,
        failedIds: state.failedIds.filter((id) => id !== action.id),
        isExhausted: false,
      }
    case 'fail':
      return failSource(state, action.failedId, action.available)
    case 'reset':
      return INITIAL_SOURCE_FALLBACK_STATE
  }
}

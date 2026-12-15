/**
 * Pure phase logic of the chapter loader.
 *
 * @module domains/manga/components/manga-chapter-list/loader-state
 * @remarks
 * `searching` → `still-looking` after {@link STILL_LOOKING_AFTER} polls →
 * `gave-up` when the polls are exhausted with no chapters; `done` as soon as
 * chapters exist. No DOM here: `loader.ts` applies the phase.
 */

export type LoaderPhase = 'searching' | 'still-looking' | 'gave-up' | 'done'

/** Polls without chapters before the status line admits it is slow. */
export const STILL_LOOKING_AFTER = 4

/** Status line per live phase. */
export const LOADER_STATUS = {
  searching: 'Searching sources for chapters…',
  'still-looking': 'Still looking — this can take a moment',
} as const

/** Phase after `polls` completed polls. */
export const phaseFor = ({
  polls,
  maxPolls,
  hasChapters,
}: {
  polls: number
  maxPolls: number
  hasChapters: boolean
}): LoaderPhase => {
  if (hasChapters) return 'done'
  if (polls >= maxPolls) return 'gave-up'
  return polls >= STILL_LOOKING_AFTER ? 'still-looking' : 'searching'
}

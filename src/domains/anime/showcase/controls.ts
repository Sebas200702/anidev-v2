/**
 * Control factories shared by the anime showcase entries.
 *
 * @module domains/anime/showcase/controls
 */
import { ANIME_STATUSES } from '@anime/constants'
import type { ShowcaseEntry } from '@components/showcase'

type Control = NonNullable<ShowcaseEntry['controls']>[number]

/** Status select bound to the prop at `name` (e.g. `anime.status`). */
export const animeStatusControl = (name: string): Control => ({
  name,
  label: 'Status',
  kind: 'select',
  options: ANIME_STATUSES,
})

/** Score number input bound to the prop at `name`. */
export const animeScoreControl = (name: string): Control => ({
  name,
  label: 'Score',
  kind: 'number',
})

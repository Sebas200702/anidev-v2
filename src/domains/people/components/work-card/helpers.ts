/**
 * Pure helpers of the people-domain work cards and rows.
 *
 * @module domains/people/components/work-card/helpers
 */
import type { PeopleMedium } from '@people/types'

type Work = { medium: PeopleMedium; malId: number }

const MEDIUM_LABELS: Record<PeopleMedium, string> = {
  anime: 'Anime',
  manga: 'Manga',
}

/** Detail URL of a work; its page redirects to the canonical slug. */
export const getWorkHref = ({ medium, malId }: Work): string =>
  `/${medium}/${malId}`

/** Mono line under a work title: `Anime`, `Manga`. */
export const getWorkMeta = ({ medium }: Work): string => MEDIUM_LABELS[medium]

/**
 * Pure helpers of the people-domain work cards and rows.
 *
 * @module domains/people/components/work-card/helpers
 */
import type { CastRole, PeopleMedium } from '@people/types'
import { buildCatalogHref } from '@utils/entity-route'

type Work = { medium: PeopleMedium; malId: number; title: string }

const MEDIUM_LABELS: Record<PeopleMedium, string> = {
  anime: 'Anime',
  manga: 'Manga',
}

/** Canonical slug URL of a work, so the click skips the id redirect. */
export const getWorkHref = ({ medium, malId, title }: Work): string =>
  buildCatalogHref(medium, malId, title)

/** Mono line under a work title: `Anime`, `Manga`. */
export const getWorkMeta = ({ medium }: Pick<Work, 'medium'>): string =>
  MEDIUM_LABELS[medium]

/** Line of a work card: `Anime · Supporting`. */
export const getWorkCardMeta = ({
  medium,
  role,
}: {
  medium: PeopleMedium
  role?: CastRole
}): string => [getWorkMeta({ medium }), role].filter(Boolean).join(' · ')

/**
 * URL state of the person page drill-down: which bar or position is picked,
 * its links and its list header.
 *
 * @module domains/people/components/person-details/drill
 */
import { DECADE_ANIME_MAX, DECADE_ANIME_PAGE_SIZE } from '@people/constants'
import type { PersonProfile, PersonStats } from '@people/types'
import type { DrillSelection } from '@people/utils/load-person-sections'
import { buildPersonHref } from '@people/utils/people-href'

/** Link that picks a decade (`?decade=2010#decades`). */
export const getDecadeHref = (profile: PersonProfile, decade: number) =>
  `${buildPersonHref(profile)}?decade=${decade}#decades`

/** Link that picks a position (`?position=Director#positions`). */
export const getPositionHref = (profile: PersonProfile, position: string) =>
  `${buildPersonHref(profile)}?position=${encodeURIComponent(position)}#positions`

/** What the drill-down list shows and where its controls lead. */
export interface DrillView {
  title: string
  total: number
  clearHref: string
  /** Link that lists more, when the list may hold more than it shows. */
  moreHref?: string
  moreCount: number
}

/**
 * Header, total and controls of the picked list.
 *
 * @param profile - The person (for the canonical URL)
 * @param stats - Aggregates holding the decade and position totals
 * @param drill - The pick and how many works are loaded
 * @param shown - How many works came back
 */
export const getDrillView = (
  profile: PersonProfile,
  stats: PersonStats | null,
  drill: DrillSelection,
  shown: number
): DrillView => {
  const isDecade = drill.kind === 'decade'
  const total = isDecade
    ? (stats?.animeByDecade.find(({ decade }) => decade === drill.decade)
        ?.count ?? 0)
    : (stats?.positions.find(({ name }) => name === drill.position)?.count ?? 0)
  const title = isDecade ? `${drill.decade}s` : drill.position
  const base = buildPersonHref(profile)
  const query = isDecade
    ? `decade=${drill.decade}`
    : `position=${encodeURIComponent(drill.position)}`
  const anchor = isDecade ? '#decades' : '#positions'
  const moreCount = Math.min(DECADE_ANIME_PAGE_SIZE, total - shown)
  const canMore = moreCount > 0 && drill.limit < DECADE_ANIME_MAX
  return {
    title,
    total,
    clearHref: `${base}${anchor}`,
    moreHref: canMore
      ? `${base}?${query}&show=${drill.limit + DECADE_ANIME_PAGE_SIZE}${anchor}`
      : undefined,
    moreCount: Math.max(moreCount, 0),
  }
}

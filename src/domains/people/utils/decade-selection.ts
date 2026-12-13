/**
 * Parses the drill-down of the person page
 * (`?decade=2010` or `?position=Director`, plus `show=48`).
 *
 * @module domains/people/utils/decade-selection
 */
import { DECADE_ANIME_MAX, DECADE_ANIME_PAGE_SIZE } from '@people/constants'
import type { DrillSelection } from '@people/utils/load-person-sections'

const MAX_POSITION_LENGTH = 80

const parseLimit = (show: string | null): number => {
  const asked = Number(show)
  if (!Number.isInteger(asked) || asked <= DECADE_ANIME_PAGE_SIZE) {
    return DECADE_ANIME_PAGE_SIZE
  }
  return Math.min(asked, DECADE_ANIME_MAX)
}

/**
 * Reads the pick from the query string. `decade` is a multiple of 10 between
 * 1900 and 2090; `position` a non-empty name. The two never combine (they
 * count different things: voiced anime vs staff credits), `position` wins.
 *
 * @param params - Query string of the page
 * @returns The selection, or `undefined` when none is valid
 */
export const parseDrillSelection = (
  params: URLSearchParams
): DrillSelection | undefined => {
  const limit = parseLimit(params.get('show'))
  const position = params.get('position')?.trim() ?? ''
  if (position !== '' && position.length <= MAX_POSITION_LENGTH) {
    return { kind: 'position', position, limit }
  }
  const raw = params.get('decade')
  const decade = Number(raw)
  const isDecade = raw !== null && Number.isInteger(decade) && decade % 10 === 0
  if (!isDecade || decade < 1900 || decade > 2090) return undefined
  return { kind: 'decade', decade, limit }
}

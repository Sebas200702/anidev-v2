/**
 * Reads and builds the person page filter
 * (`/staff/65/x/roles?decade=2010s`, `/staff/65/x/credits?position=Director`).
 *
 * @module domains/people/utils/person-filter/util
 * @remarks
 * A filter only exists on the tab that lists its works; on any other tab
 * (Overview included) the query is ignored, so the page renders as without it.
 */
import { buildPersonHref } from '@people/utils/people-href'
import {
  FILTER_DECADE_RANGE,
  MAX_POSITION_LENGTH,
  PERSON_FILTER_NOUN,
  PERSON_FILTER_TAB,
} from './constants'
import type { PersonFilter } from './types'

type Person = Parameters<typeof buildPersonHref>[0]

const DECADE_PARAM = /^(\d{4})s?$/

const parseDecade = (raw: string | null): PersonFilter | undefined => {
  const decade = Number(DECADE_PARAM.exec(raw?.trim() ?? '')?.[1])
  const { min, max } = FILTER_DECADE_RANGE
  if (!Number.isInteger(decade) || decade % 10 !== 0) return undefined
  if (decade < min || decade > max) return undefined
  return { kind: 'decade', decade }
}

const parsePosition = (raw: string | null): PersonFilter | undefined => {
  const position = raw?.trim() ?? ''
  if (position === '' || position.length > MAX_POSITION_LENGTH) return undefined
  return { kind: 'position', position }
}

/**
 * Reads the filter that applies to a tab. `decade` is a multiple of 10
 * between 1900 and 2090 (`2010` or `2010s`); `position` a non-empty name.
 *
 * @param tab - Active tab
 * @param params - Query string of the page
 * @returns The filter, or `undefined` when the tab has none or it is invalid
 */
export const parsePersonFilter = (
  tab: string,
  params: URLSearchParams
): PersonFilter | undefined => {
  if (tab === PERSON_FILTER_TAB.decade) return parseDecade(params.get('decade'))
  if (tab === PERSON_FILTER_TAB.position) {
    return parsePosition(params.get('position'))
  }
  return undefined
}

/** Query of a filter (`decade=2010s`, `position=Theme%20Song%20Performance`). */
export const getFilterQuery = (filter: PersonFilter): string =>
  filter.kind === 'decade'
    ? `decade=${filter.decade}s`
    : `position=${encodeURIComponent(filter.position)}`

/** Tab that lists the works behind a filter kind. */
export const getFilterTab = (kind: PersonFilter['kind']) =>
  PERSON_FILTER_TAB[kind]

/** Link to the tab, narrowed to a decade or a position. */
export const getFilterHref = (person: Person, filter: PersonFilter): string =>
  `${buildPersonHref(person, getFilterTab(filter.kind))}?${getFilterQuery(filter)}`

/** Chip text: `2010s` or the position name. */
export const getFilterLabel = (filter: PersonFilter): string =>
  filter.kind === 'decade' ? `${filter.decade}s` : filter.position

/** What the filter's total counts (`anime`, `works`). */
export const getFilterNoun = (filter: PersonFilter): string =>
  PERSON_FILTER_NOUN[filter.kind]

/** Link that lists everything in one filter kind's tab again. */
export const getFilterClearHref = (person: Person, filter: PersonFilter) =>
  buildPersonHref(person, getFilterTab(filter.kind))

/**
 * Canonical URLs of the character and person pages.
 *
 * @module domains/people/utils/people-href/util
 * @remarks
 * `/character/:malId/:slug[/:tab]` and `/staff/:malId/:slug[/:tab]`. The slug
 * is the name in reading order (`Given Family`), so it is derived, never
 * stored: a renamed record simply redirects (301) to its new slug.
 */
import { DEFAULT_PEOPLE_TAB, PEOPLE_SLUG_FALLBACK } from '@people/constants'
import { formatPersonName } from '@utils/person-name'
import { slugify } from '@utils/string'

type Entity = { malId: number; name: string }
type Kind = keyof typeof PEOPLE_SLUG_FALLBACK

/**
 * URL slug of a MAL name.
 *
 * @param name - Name as stored (`Family, Given`)
 * @param kind - Entity kind, for the fallback of names with no letters
 * @returns Lowercase hyphenated slug (`shinichirou-watanabe`)
 */
export const getPeopleSlug = (name: string, kind: Kind): string =>
  slugify(formatPersonName(name)) || PEOPLE_SLUG_FALLBACK[kind]

const buildHref = (
  base: string,
  { malId, name }: Entity,
  kind: Kind,
  tab: string
) => {
  const path = `${base}/${malId}/${encodeURIComponent(getPeopleSlug(name, kind))}`
  return tab === DEFAULT_PEOPLE_TAB ? path : `${path}/${tab}`
}

/**
 * Canonical URL of a character page or one of its tabs.
 *
 * @example
 * ```ts
 * buildCharacterHref({ malId: 422, name: 'Guts' }, 'voices')
 * // '/character/422/guts/voices'
 * ```
 */
export const buildCharacterHref = (
  character: Entity,
  tab: string = DEFAULT_PEOPLE_TAB
): string => buildHref('/character', character, 'character', tab)

/**
 * Canonical URL of a person (staff or voice actor) page or one of its tabs.
 *
 * @example
 * ```ts
 * buildPersonHref({ malId: 65, name: 'Miyano, Mamoru' })
 * // '/staff/65/mamoru-miyano'
 * ```
 */
export const buildPersonHref = (
  person: Entity,
  tab: string = DEFAULT_PEOPLE_TAB
): string => buildHref('/staff', person, 'person', tab)

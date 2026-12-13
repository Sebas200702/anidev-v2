/**
 * SSR loader and canonical-URL resolver of the character and person pages.
 *
 * @module domains/people/utils/resolve-people-page/util
 */
import { parseMalId } from '@anime/utils/parse-mal-id'
import {
  CHARACTER_PAGE_TABS,
  DEFAULT_PEOPLE_TAB,
  PERSON_PAGE_TABS,
} from '@people/constants'
import { characterService, personService } from '@people/services'
import type { CharacterProfile, PersonProfile } from '@people/types'
import {
  buildCharacterHref,
  buildPersonHref,
  getPeopleSlug,
} from '@people/utils/people-href'
import { InfraError } from '@shared/errors/app-error'
import type { PeoplePageResolution, ResolveParams } from './types'

type Entity = { malId: number; name: string }

type Config<T extends Entity, Tab extends string> = {
  tabs: readonly Tab[]
  load: (malId: number) => Promise<T>
  slugOf: (entity: T) => string
  buildHref: (entity: T, tab: Tab) => string
}

const resolvePage = async <T extends Entity, Tab extends string>(
  { malId: rawMalId, slug, tab: rawTab }: ResolveParams,
  { tabs, load, slugOf, buildHref }: Config<T, Tab>
): Promise<PeoplePageResolution<T, Tab>> => {
  const malId = parseMalId(rawMalId)
  if (malId === undefined) return { kind: 'not-found' }
  const tab = rawTab === undefined ? tabs[0] : tabs.find((id) => id === rawTab)
  if (tab === undefined) return { kind: 'not-found' }

  let profile: T
  try {
    profile = await load(malId)
  } catch (error) {
    if (error instanceof InfraError) return { kind: 'degraded' }
    return { kind: 'not-found' }
  }

  const isExplicitOverview = rawTab === DEFAULT_PEOPLE_TAB
  if (slug !== slugOf(profile) || isExplicitOverview) {
    return { kind: 'redirect', location: buildHref(profile, tab) }
  }
  return { kind: 'ok', profile, tab }
}

/**
 * Validates `malId` and `tab`, loads the character and decides whether the
 * page renders, redirects (301) to the canonical URL, 404s or degrades (503).
 *
 * @param params - Raw route params (`malId`, `slug`, optional `tab`)
 * @returns Discriminated resolution for the Astro page frontmatter
 * @remarks
 * A stale slug redirects to the canonical slug keeping the tab, an explicit
 * `overview` segment to the bare URL, an unknown tab is a 404.
 */
export const resolveCharacterPage = (params: ResolveParams) =>
  resolvePage<CharacterProfile, (typeof CHARACTER_PAGE_TABS)[number]>(params, {
    tabs: CHARACTER_PAGE_TABS,
    load: async (malId) => (await characterService.getProfile(malId)).value,
    slugOf: ({ name }) => getPeopleSlug(name, 'character'),
    buildHref: buildCharacterHref,
  })

/**
 * Same as {@link resolveCharacterPage} for a person (staff or voice actor).
 *
 * @param params - Raw route params (`malId`, `slug`, optional `tab`)
 * @returns Discriminated resolution for the Astro page frontmatter
 */
export const resolvePersonPage = (params: ResolveParams) =>
  resolvePage<PersonProfile, (typeof PERSON_PAGE_TABS)[number]>(params, {
    tabs: PERSON_PAGE_TABS,
    load: async (malId) => (await personService.getProfile(malId)).value,
    slugOf: ({ name }) => getPeopleSlug(name, 'person'),
    buildHref: buildPersonHref,
  })

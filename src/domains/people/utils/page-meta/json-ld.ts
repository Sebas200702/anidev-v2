/**
 * JSON-LD graphs of the character and staff pages and their tabs.
 *
 * @module domains/people/utils/page-meta/json-ld
 */
import type { CharacterProfile, PersonProfile } from '@people/types'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import {
  buildEntityBreadcrumb,
  buildJsonLdGraph,
  buildPersonJsonLd,
} from '@seo/utils/json-ld'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'
import { formatPersonName } from '@utils/person-name'
import { buildCareerJsonLd } from './career-json-ld'
import { buildCharacterDescription, buildPersonDescription } from './util'

/** Input of {@link buildCharacterPageJsonLd} / {@link buildPersonPageJsonLd}. */
export interface PeoplePageJsonLdInput<T> {
  baseUrl: string
  profile: T
  tab: string
}

/** `Person` (fictional) + `BreadcrumbList` of a character page or tab. */
export const buildCharacterPageJsonLd = ({
  baseUrl,
  profile,
  tab,
}: PeoplePageJsonLdInput<CharacterProfile>) => {
  const name = formatPersonName(profile.name)
  const path = buildCharacterHref(profile)
  const tabLabel =
    tab === 'overview' ? undefined : getOgTabLabel('character', tab)
  return buildJsonLdGraph([
    buildPersonJsonLd({
      baseUrl,
      url: path,
      name,
      alternateNames: profile.nameKanji ? [profile.nameKanji] : [],
      description: buildCharacterDescription(profile),
      imagePath: profile.imageUrl,
      gender: profile.gender,
    }),
    buildEntityBreadcrumb({
      baseUrl,
      section: 'character',
      entity: { name, path },
      tab: tabLabel
        ? { name: tabLabel, path: buildCharacterHref(profile, tab) }
        : undefined,
    }),
  ])
}

/** `Person` + `BreadcrumbList` of a staff page or tab. */
export const buildPersonPageJsonLd = ({
  baseUrl,
  profile,
  tab,
}: PeoplePageJsonLdInput<PersonProfile>) => {
  const name = formatPersonName(profile.name)
  const path = buildPersonHref(profile)
  const tabLabel = tab === 'overview' ? undefined : getOgTabLabel('staff', tab)
  const person = buildPersonJsonLd({
    baseUrl,
    url: path,
    name,
    alternateNames: [profile.name, profile.nameNative ?? ''].filter(Boolean),
    description: buildPersonDescription(profile),
    imagePath: profile.imageUrl,
    birthDate: profile.birthday,
    gender: profile.gender,
  })
  return buildJsonLdGraph([
    { ...person, ...buildCareerJsonLd(profile, tab) },
    buildEntityBreadcrumb({
      baseUrl,
      section: 'staff',
      entity: { name, path },
      tab: tabLabel
        ? { name: tabLabel, path: buildPersonHref(profile, tab) }
        : undefined,
    }),
  ])
}

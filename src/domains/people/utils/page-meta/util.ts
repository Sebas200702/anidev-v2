/**
 * Head metadata of the character and staff pages and their tabs.
 *
 * @module domains/people/utils/page-meta/util
 */
import { parseAbout } from '@people/utils/about-facts'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildEntityMeta } from '@seo/utils/tab-meta'
import { formatPersonName } from '@utils/person-name'

interface Profile {
  malId: number
  name: string
  about: string | null
}

/** Meta description of a character: the about prose, or a template. */
export const buildCharacterDescription = (profile: Profile) =>
  buildMetaDescription(
    parseAbout(profile.about).prose,
    `${formatPersonName(profile.name)}: appearances, voice actors and profile of the character on AniDev.`
  )

/** Meta description of a staff member: the about prose, or a template. */
export const buildPersonDescription = (profile: Profile) =>
  buildMetaDescription(
    parseAbout(profile.about).prose,
    `${formatPersonName(profile.name)}: credits, voice roles and profile on AniDev.`
  )

/** Title, description, card, canonical and `og:type` of a character page. */
export const buildCharacterPageMeta = (profile: Profile, tab: string) => {
  const name = formatPersonName(profile.name)
  return buildEntityMeta({
    section: 'character',
    id: profile.malId,
    name,
    tab,
    description: buildCharacterDescription(profile),
    href: buildCharacterHref(profile, tab),
  })
}

/** Title, description, card, canonical and `og:type` of a staff page. */
export const buildPersonPageMeta = (profile: Profile, tab: string) => {
  const name = formatPersonName(profile.name)
  return buildEntityMeta({
    section: 'staff',
    id: profile.malId,
    name,
    tab,
    description: buildPersonDescription(profile),
    href: buildPersonHref(profile, tab),
  })
}

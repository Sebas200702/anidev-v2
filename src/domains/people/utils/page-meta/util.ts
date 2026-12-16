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

/** Title, description, card, canonical and `og:type` of a character page. */
export const buildCharacterPageMeta = (profile: Profile, tab: string) => {
  const name = formatPersonName(profile.name)
  return buildEntityMeta({
    section: 'character',
    id: profile.malId,
    name,
    tab,
    description: buildMetaDescription(
      parseAbout(profile.about).prose,
      `${name}: appearances, voice actors and profile of the character on AniDev.`
    ),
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
    description: buildMetaDescription(
      parseAbout(profile.about).prose,
      `${name}: credits, voice roles and profile on AniDev.`
    ),
    href: buildPersonHref(profile, tab),
  })
}

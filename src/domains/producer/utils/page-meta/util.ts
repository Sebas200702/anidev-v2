/**
 * Head metadata of the studio and magazine pages and their tabs.
 *
 * @module domains/producer/utils/page-meta/util
 */
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildEntityMeta } from '@seo/utils/tab-meta'
import { buildEntityHref } from '@utils/entity-route'

interface StudioInput {
  malId: number
  name: string
  slug: string
  about: string | null
}

interface MagazineInput {
  malId: number
  name: string
  slug: string
  series: number
}

/** Meta description of a studio: its about text, or a template. */
export const buildStudioDescription = (studio: StudioInput) =>
  buildMetaDescription(
    studio.about,
    `${studio.name}: anime produced by the studio, on AniDev.`
  )

/** Meta description of a magazine. */
export const buildMagazineDescription = (magazine: MagazineInput) =>
  buildMetaDescription(
    `${magazine.name}: ${magazine.series.toLocaleString('en-US')} manga series serialized in the magazine.`,
    `${magazine.name}: manga series serialized in the magazine, on AniDev.`
  )

/** Title, description, card, canonical and `og:type` of a studio page. */
export const buildStudioPageMeta = (studio: StudioInput, tab: string) =>
  buildEntityMeta({
    section: 'studio',
    id: studio.malId,
    name: studio.name,
    tab,
    description: buildStudioDescription(studio),
    href: buildEntityHref(
      { section: 'studio', malId: studio.malId, slug: studio.slug },
      tab
    ),
  })

/** Title, description, card, canonical and `og:type` of a magazine page. */
export const buildMagazinePageMeta = (magazine: MagazineInput, tab: string) =>
  buildEntityMeta({
    section: 'magazine',
    id: magazine.malId,
    name: magazine.name,
    tab,
    description: buildMagazineDescription(magazine),
    href: buildEntityHref(
      { section: 'magazine', malId: magazine.malId, slug: magazine.slug },
      tab
    ),
  })

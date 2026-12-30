/**
 * Head metadata of the studio and magazine pages and their tabs.
 *
 * @module domains/producer/utils/page-meta/util
 */
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildEntityMeta } from '@seo/utils/tab-meta'
import { buildEntityHref } from '@utils/entity-route'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { groupNumber } from '@shared/i18n/format/number'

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
export const buildStudioDescription = (studio: StudioInput, locale?: Locale) =>
  buildMetaDescription(
    studio.about,
    translator(locale)('{name}: anime produced by the studio, on AniDev.', {
      name: studio.name,
    })
  )

/** Meta description of a magazine. */
export const buildMagazineDescription = (
  magazine: MagazineInput,
  locale?: Locale
) => {
  const t = translator(locale)
  return buildMetaDescription(
    t('{name}: {count} manga series serialized in the magazine.', {
      name: magazine.name,
      count: groupNumber(locale, magazine.series),
    }),
    t('{name}: manga series serialized in the magazine, on AniDev.', {
      name: magazine.name,
    })
  )
}

/** Title, description, card, canonical and `og:type` of a studio page. */
export const buildStudioPageMeta = (
  studio: StudioInput,
  tab: string,
  locale?: Locale
) =>
  buildEntityMeta({
    section: 'studio',
    id: studio.malId,
    name: studio.name,
    tab,
    locale,
    description: buildStudioDescription(studio, locale),
    href: buildEntityHref(
      { section: 'studio', malId: studio.malId, slug: studio.slug },
      tab
    ),
  })

/** Title, description, card, canonical and `og:type` of a magazine page. */
export const buildMagazinePageMeta = (
  magazine: MagazineInput,
  tab: string,
  locale?: Locale
) =>
  buildEntityMeta({
    section: 'magazine',
    id: magazine.malId,
    name: magazine.name,
    tab,
    locale,
    description: buildMagazineDescription(magazine, locale),
    href: buildEntityHref(
      { section: 'magazine', malId: magazine.malId, slug: magazine.slug },
      tab
    ),
  })

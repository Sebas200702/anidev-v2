/**
 * Head metadata of an entity page or one of its tabs.
 *
 * @module domains/seo/utils/tab-meta/util
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { OG_SECTION_LABELS, type OgSection } from '@seo/constants/og-image'
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildOgImageUrl } from '@seo/utils/og-image/build-url'
import { getOgTabLabel } from '@seo/utils/og-image/tab-label'
import { buildEntityTitle, buildTabTitle } from '@seo/utils/page-title'
import type { OgType } from '@utils/social-meta'

/** Default `og:type` of each section (anime movies override it). */
const OG_TYPE_BY_SECTION: Record<OgSection, OgType> = {
  anime: 'video.tv_show',
  manga: 'book',
  character: 'profile',
  staff: 'profile',
  studio: 'website',
  magazine: 'website',
  artist: 'profile',
  music: 'music.song',
}

/** Input of {@link buildEntityMeta}. */
export interface EntityMetaInput {
  section: OgSection
  /** Entity id as in the page URL (the card route key). */
  id: number
  name: string
  /** Tab id; `overview` and `undefined` mean the entity itself. */
  tab?: string
  /** Entity description, already built with `buildMetaDescription`. */
  description: string
  /** Resolved canonical href of this page or tab (from the href helpers). */
  href: string
  /** Overrides the section default (e.g. `video.movie`). */
  ogType?: OgType
  /** Language of the tab description. */
  locale?: Locale
}

/** Props a page hands to the base layout. */
export interface EntityMeta {
  title: string
  description: string
  imageUrl: string
  imageAlt: string
  url: string
  ogType: OgType
}

/**
 * Title, description, card and canonical of an entity page or tab.
 *
 * @remarks A tab description is a short tab sentence followed by the entity
 * description; the card and title share the `OG_TAB_LABELS` label.
 */
export const buildEntityMeta = ({
  section,
  id,
  name,
  tab,
  description,
  href,
  ogType,
  locale,
}: EntityMetaInput): EntityMeta => {
  const t = translator(locale)
  const label = getOgTabLabel(section, tab)
  const tabId = label ? tab : undefined
  return {
    title: label
      ? buildTabTitle(section, name, tabId)
      : buildEntityTitle(section, name),
    description: label
      ? buildMetaDescription(
          `${
            locale === 'es-419'
              ? t('{name} on AniDev: {section}.', { name, section: t(label) })
              : `Explore the ${label.toLowerCase()} of ${name} on AniDev.`
          } ${description}`,
          description
        )
      : description,
    imageUrl: buildOgImageUrl(section, id, tabId),
    imageAlt: `${name} - ${label ?? OG_SECTION_LABELS[section]} on AniDev`,
    url: href,
    ogType: ogType ?? OG_TYPE_BY_SECTION[section],
  }
}

/**
 * Head metadata of the manga page and its tabs.
 *
 * @module domains/manga/utils/page-meta/util
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildEntityMeta } from '@seo/utils/tab-meta'
import { buildEntityHref } from '@utils/entity-route'

/** Meta description of a manga: its synopsis, or a template when empty. */
export const buildMangaDescription = (
  manga: { title: string; synopsis: string },
  locale?: Locale
) =>
  buildMetaDescription(
    manga.synopsis,
    translator(locale)(
      'Read {title} on AniDev: chapters, characters, authors and related works.',
      { title: manga.title }
    )
  )

/** Title, description, card, canonical and `og:type` of a manga page. */
export const buildMangaPageMeta = (
  manga: { malId: number; title: string; slug: string; synopsis: string },
  tab: string,
  locale?: Locale
) =>
  buildEntityMeta({
    section: 'manga',
    id: manga.malId,
    name: manga.title,
    tab,
    locale,
    description: buildMangaDescription(manga, locale),
    href: buildEntityHref(
      { section: 'manga', malId: manga.malId, slug: manga.slug },
      tab
    ),
  })

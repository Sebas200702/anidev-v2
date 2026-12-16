/**
 * Head metadata of the manga page and its tabs.
 *
 * @module domains/manga/utils/page-meta/util
 */
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildEntityMeta } from '@seo/utils/tab-meta'
import { buildEntityHref } from '@utils/entity-route'

/** Title, description, card, canonical and `og:type` of a manga page. */
export const buildMangaPageMeta = (
  manga: { malId: number; title: string; slug: string; synopsis: string },
  tab: string
) =>
  buildEntityMeta({
    section: 'manga',
    id: manga.malId,
    name: manga.title,
    tab,
    description: buildMetaDescription(
      manga.synopsis,
      `Read ${manga.title} on AniDev: chapters, characters, authors and related works.`
    ),
    href: buildEntityHref(
      { section: 'manga', malId: manga.malId, slug: manga.slug },
      tab
    ),
  })

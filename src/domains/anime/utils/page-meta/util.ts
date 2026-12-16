/**
 * Head metadata of the anime page and its tabs.
 *
 * @module domains/anime/utils/page-meta/util
 */
import {
  type AnimeDetailTab,
  buildAnimeTabHref,
} from '@anime/utils/anime-detail-tab'
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildEntityMeta } from '@seo/utils/tab-meta'

/** Input of {@link buildAnimePageMeta}. */
export interface AnimePageMetaInput {
  anime: { malId: number; title: string; slug: string; synopsis: string }
  tab: AnimeDetailTab
  /** `full.type` (`TV`, `Movie`, …); movies get `og:type` `video.movie`. */
  format?: string
}

/** Title, description, card, canonical and `og:type` of an anime page. */
export const buildAnimePageMeta = ({
  anime,
  tab,
  format,
}: AnimePageMetaInput) =>
  buildEntityMeta({
    section: 'anime',
    id: anime.malId,
    name: anime.title,
    tab,
    description: buildMetaDescription(
      anime.synopsis,
      `Watch ${anime.title} online on AniDev: episodes, characters, voice actors, staff, openings and endings.`
    ),
    href: buildAnimeTabHref({ malId: anime.malId, slug: anime.slug, tab }),
    ogType: format === 'Movie' ? 'video.movie' : undefined,
  })

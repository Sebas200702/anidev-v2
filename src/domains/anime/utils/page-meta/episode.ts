/**
 * Head metadata and breadcrumbs of the anime episode page.
 *
 * @module domains/anime/utils/page-meta/episode
 */
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildCatalogHref } from '@utils/entity-route'

/** Input of {@link buildEpisodePageMeta}. */
export interface EpisodePageMetaInput {
  anime: { malId: number; title: string }
  episode: { number: number; title?: string | null; synopsis?: string | null }
  entity: { titleEnglish?: string | null; titleJapanese?: string | null }
  isLocked: boolean
}

/** Breadcrumbs, title and meta description of an episode page. */
export const buildEpisodePageMeta = ({
  anime,
  episode,
  entity,
  isLocked,
}: EpisodePageMetaInput) => ({
  crumbs: [
    { label: 'Anime', href: '/search/anime' },
    {
      label: anime.title,
      href: buildCatalogHref('anime', anime.malId, anime.title),
      titleEnglish: entity.titleEnglish,
      titleJapanese: entity.titleJapanese,
    },
    { label: `Episode ${episode.number}` },
  ],
  title: episode.title
    ? `${anime.title} Episode ${episode.number}: ${episode.title} - AniDev`
    : `${anime.title} Episode ${episode.number} - AniDev`,
  description: buildMetaDescription(
    episode.synopsis,
    isLocked
      ? `${anime.title} episode ${episode.number} is coming soon to AniDev.`
      : `Watch ${anime.title} episode ${episode.number} online on AniDev.`
  ),
})

/**
 * Head metadata and breadcrumbs of the anime episode page.
 *
 * @module domains/anime/utils/page-meta/episode
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { buildMetaDescription } from '@seo/utils/meta-description'
import { buildCatalogHref } from '@utils/entity-route'

/** Input of {@link buildEpisodePageMeta}. */
export interface EpisodePageMetaInput {
  anime: { malId: number; title: string }
  episode: { number: number; title?: string | null; synopsis?: string | null }
  entity: { titleEnglish?: string | null; titleJapanese?: string | null }
  isLocked: boolean
  locale?: Locale
}

/** Breadcrumbs, title and meta description of an episode page. */
export const buildEpisodePageMeta = ({
  anime,
  episode,
  entity,
  isLocked,
  locale,
}: EpisodePageMetaInput) => {
  const t = translator(locale)
  const values = { title: anime.title, number: episode.number }
  return {
    crumbs: [
      { label: 'Anime', href: '/search/anime' },
      {
        label: anime.title,
        href: buildCatalogHref('anime', anime.malId, anime.title),
        titleEnglish: entity.titleEnglish,
        titleJapanese: entity.titleJapanese,
      },
      { label: t('Episode {number}', { number: episode.number }) },
    ],
    title: episode.title
      ? t('{title} Episode {number}: {episode} - AniDev', {
          ...values,
          episode: episode.title,
        })
      : t('{title} Episode {number} - AniDev', values),
    description: buildMetaDescription(
      episode.synopsis,
      isLocked
        ? t('{title} episode {number} is coming soon to AniDev.', values)
        : t('Watch {title} episode {number} online on AniDev.', values)
    ),
  }
}

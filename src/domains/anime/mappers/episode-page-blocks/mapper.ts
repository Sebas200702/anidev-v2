/**
 * Episode page blocks — the item context and parent entity of an episode.
 *
 * @module domains/anime/mappers/episode-page-blocks/mapper
 */
import { buildAnimeTabHref } from '@anime/utils/anime-detail-tab'
import {
  buildAnimeMeta,
  formatAiredDate,
  formatWatched,
  pickAltTitle,
  toEpisodeNavCard,
} from './helpers'
import type { AnimeDetails, AnimeFullDetails } from '@anime/types'
import type {
  AnimeEntityBlock,
  EpisodePageBlocks,
  EpisodePageBlocksInput,
} from './types'

/**
 * Builds the props of the episode `ItemContext` and the anime `ParentEntityCard`.
 *
 * @remarks Pure. The full record supplies score, rank, format, season, studio
 * and genres; without it the card keeps the light record's genres and
 * synopsis and shows no meta row.
 * @example
 * const { context, entity } = mapEpisodePageBlocks({ episode, anime, full })
 */
export const mapEpisodePageBlocks = ({
  episode,
  anime,
  full,
  progress,
  neighbours,
  hrefFor,
}: EpisodePageBlocksInput): EpisodePageBlocks => {
  const toCard = (isNext: boolean) => {
    const neighbour = isNext ? neighbours?.next : neighbours?.previous
    return neighbour && hrefFor
      ? toEpisodeNavCard(neighbour, hrefFor, isNext)
      : undefined
  }
  const number = String(episode.number).padStart(2, '0')
  return {
    context: {
      kind: 'episode',
      aspect: 'video',
      kicker: `This episode · E${number}`,
      title: episode.title.trim() || `Episode ${episode.number}`,
      imageUrl: episode.imageUrl || undefined,
      meta: [
        { icon: 'calendar', label: formatAiredDate(episode.aired) },
        { icon: 'clock', label: episode.duration ?? '' },
        { icon: 'progress', label: formatWatched(progress) },
      ].filter(
        ({ label }) => label !== ''
      ) as EpisodePageBlocks['context']['meta'],
      description: episode.synopsis,
      progress,
      nav: neighbours
        ? { previous: toCard(false), next: toCard(true) }
        : undefined,
    },
    entity: mapAnimeEntityBlock(anime, full),
  }
}

/**
 * Props of the anime's horizontal `ParentEntityCard`.
 *
 * @remarks Shared by the episode page and the song details page. The full
 * record supplies score, rank, format, season, studio and genres; without it
 * the card keeps the light record's genres and synopsis and no meta row.
 * @example
 * const entity = mapAnimeEntityBlock(anime, full)
 */
export const mapAnimeEntityBlock = (
  anime: AnimeDetails,
  full: AnimeFullDetails | null
): AnimeEntityBlock => ({
  kind: 'anime',
  title: anime.title,
  altTitle: pickAltTitle(full),
  href: buildAnimeTabHref({
    malId: anime.malId,
    slug: anime.slug,
    tab: 'overview',
  }),
  imageUrl: anime.imageUrl || undefined,
  meta: buildAnimeMeta(full),
  genres: full ? full.genres.map(({ name }) => name) : anime.genres,
  synopsis: full?.synopsis || anime.synopsis,
})

/**
 * Maps database rows into the full anime detail API payload.
 *
 * @module domains/anime/mappers/anime-full/mapper
 */
import type { AnimeExternalIds, AnimeFullDetails } from '@anime/types'
import { mapMusicListToAnimeMusic } from '@anime/mappers/anime-music'
import { mapExternalIds } from '@anime/mappers/anime-external'
import { mapAnimeMediaItems } from '@anime/mappers/anime-media'
import { buildAnimeTitles, groupAnimeRelations } from './helpers'
import type { MapAnimeToFullDetailsInput } from './types'

/**
 * Maps aggregated anime data into an {@link AnimeFullDetails} payload.
 *
 * @param input - Source rows required for the full detail endpoint
 * @returns Expanded DTO with titled variants, grouped relations, OP/ED music, external IDs
 *
 * @remarks
 * **Titles:** Main + synonyms + optional English/Japanese from anime row (see
 * {@link buildAnimeTitles}).
 *
 * **Relations:** Grouped by `relationType` via {@link groupAnimeRelations}; related titles
 * resolved from `relationData` (empty string if related anime row missing).
 *
 * **Media:** Proxy URLs come from {@link mapAnimeMediaItems}, so each index is
 * counted inside the same (type, normalized size, source) group the `/media`
 * resolver uses and every URL serves the asset it was built from.
 *
 * **Music:** Filtered `OP` / `ED` from {@link MusicDB} via {@link mapMusicListToAnimeMusic}.
 *
 * **Nullability:** `score`, `popularityRank`, `episodes`, `rating`, `season` and
 * `synopsis` stay `null` when unknown (same as the card payloads); the UI
 * decides how to render the gap. `year`, `scoredBy`, `members`, `favorites` use
 * `?? 0`; `status` / `type` → `'Unknown'` when null.
 *
 * @see {@link animeFullDetailsSchema}
 */
export const mapAnimeToFullDetails = ({
  anime,
  genres,
  themes,
  demographics,
  media,
  titleSynonyms,
  relations,
  relationData,
  externalIds,
  animeMusic,
  producers,
}: MapAnimeToFullDetailsInput): AnimeFullDetails => {
  const titles = buildAnimeTitles(anime, titleSynonyms)

  const openings = mapMusicListToAnimeMusic(
    animeMusic.filter((m) => m.type === 'OP')
  )

  const endings = mapMusicListToAnimeMusic(
    animeMusic.filter((m) => m.type === 'ED')
  )

  const relationsGrouped = groupAnimeRelations(relations, relationData)

  const mediaItems = mapAnimeMediaItems(anime.malId, media)

  const external: AnimeExternalIds[] = mapExternalIds(externalIds)

  return {
    malId: anime.malId,
    title: anime.title,
    titles,
    year: anime.year ?? 0,
    score: anime.score ?? null,
    scoredBy: anime.scoredBy ?? 0,
    popularityRank: anime.popularityRank ?? null,
    members: anime.members ?? 0,
    favorites: anime.favorites ?? 0,
    rating: anime.rating ?? null,
    season: anime.season ?? null,
    background: anime.background ?? '',
    status: anime.status ?? 'Unknown',
    producers: producers.map((p) => ({
      name: p.name,
      role: p.role,
      malId: p.malId,
    })),
    airedFrom: anime.airedFrom?.toISOString() ?? null,
    airedTo: anime.airedTo?.toISOString() ?? null,
    trailer: anime.trailerYoutubeId
      ? {
          youtubeId: anime.trailerYoutubeId,
          embedUrl: `https://www.youtube-nocookie.com/embed/${anime.trailerYoutubeId}`,
        }
      : null,
    duration: anime.duration ?? null,
    source: anime.source ?? null,
    rank: anime.rank ?? null,
    genres: genres.map((g) => ({ name: g.name, malId: g.malId })),
    themes: themes.map((t) => ({ name: t.name, malId: t.malId })),
    demographics: demographics.map((d) => ({ name: d.name, malId: d.malId })),
    synopsis: anime.synopsis ?? null,
    trailerYoutubeId: anime.trailerYoutubeId ?? null,
    media: media.map((m, position) => ({
      mediaType: m.mediaType,
      src: mediaItems[position].url,
      size: m.size ?? 'default',
    })),
    relations: relationsGrouped,
    type: anime.type ?? 'Unknown',
    episodes: anime.episodes ?? null,
    music: {
      openings,
      endings,
    },
    externalIds: external,
  }
}

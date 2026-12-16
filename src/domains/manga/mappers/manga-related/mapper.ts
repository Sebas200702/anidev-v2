/**
 * Sorts the relations of a printed work into anime and manga.
 *
 * @module domains/manga/mappers/manga-related/mapper
 */
import { mapMangaCard } from '@manga/mappers/manga-mapper'
import type { MangaRelationRow } from '@manga/repositories/manga-related'
import { ANIME_PRONE_RELATIONS, MANGA_RELATION_ORDER } from './constants'
import { sharesTitleWord } from './helpers'
import type { ClassifiedRelations } from './types'

const relationRank = (relation: string): number => {
  const order: readonly string[] = MANGA_RELATION_ORDER
  const rank = order.indexOf(relation)
  return rank === -1 ? MANGA_RELATION_ORDER.length : rank
}

/**
 * Decides, per relation row, whether it is a real manga relation, an anime
 * the scraper filed as one, or untrustworthy.
 *
 * @param sourceTitles - Every title of the viewed work
 * @param rows - Relation rows with the same-id anime titles
 * @returns Anime ids and manga works, each deduplicated by id
 *
 * @remarks
 * `manga_relation` sometimes stores an anime id (Berserk → anime `33`), which
 * only passes the foreign key because an unrelated manga owns that number
 * (Pita-Ten). A row is:
 * - **manga** when the id is not an anime id, the manga title shares a
 *   franchise word with the work, or the type is not one anime ids hide
 *   under ({@link ANIME_PRONE_RELATIONS});
 * - **anime** when the anime with that id shares a franchise word with the
 *   work and the manga does not;
 * - **dropped** when the manga is an adult work, or when the id is both an anime and a manga, neither title
 *   matches and the type is anime-prone: nothing proves which one the
 *   relation meant.
 */
export const classifyMangaRelations = (
  sourceTitles: string[],
  rows: MangaRelationRow[]
): ClassifiedRelations => {
  const animeIds = new Set<number>()
  const works = new Map<number, ClassifiedRelations['works'][number]>()

  const ordered = [...rows].sort(
    (a, b) => relationRank(a.relationType) - relationRank(b.relationType)
  )
  for (const { relationType, target, anime, isAdult } of ordered) {
    const mangaMatches = sharesTitleWord(sourceTitles, [
      target.title,
      target.titleEnglish,
    ])
    const animeMatches =
      anime !== null &&
      sharesTitleWord(sourceTitles, [anime.title, anime.titleEnglish])

    if (anime !== null && animeMatches && !mangaMatches) {
      animeIds.add(target.malId)
    } else if (
      anime === null ||
      mangaMatches ||
      !ANIME_PRONE_RELATIONS.has(relationType)
    ) {
      if (!isAdult && !works.has(target.malId)) {
        works.set(target.malId, {
          relation: relationType,
          manga: mapMangaCard(target),
        })
      }
    }
  }
  return { animeIds: [...animeIds], works: [...works.values()] }
}

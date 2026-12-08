/**
 * Parental `safe` floor of the music queries.
 *
 * @module domains/music/repositories/safe-music/filter
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { ADULT_RATINGS } from '@anime/constants'
import {
  and,
  eq,
  exists,
  inArray,
  isNull,
  notExists,
  notInArray,
  or,
  type SQL,
} from 'drizzle-orm'

/** Anime linked to the theme whose rating satisfies `rating`. */
const linkedAnime = (rating: SQL) =>
  db
    .select({ one: animeMusic.musicId })
    .from(animeMusic)
    .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
    .where(and(eq(animeMusic.musicId, music.id), rating))

/**
 * Keeps a theme unless **every** anime it belongs to is adult.
 *
 * @remarks
 * A theme shared with at least one non-adult (or unrated) anime stays visible;
 * a theme with no anime link at all is not an adult theme either.
 */
export const safeMusicFilter = (): SQL =>
  or(
    notExists(linkedAnime(inArray(anime.rating, [...ADULT_RATINGS]))),
    exists(
      linkedAnime(
        or(
          isNull(anime.rating),
          notInArray(anime.rating, [...ADULT_RATINGS])
        ) as SQL
      )
    )
  ) as SQL

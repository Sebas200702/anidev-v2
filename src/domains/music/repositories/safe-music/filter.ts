/**
 * Parental `safe` floor of the music queries.
 *
 * @module domains/music/repositories/safe-music/filter
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { animeMusic } from '@db/schemas/anime-entity-relations'
import { music } from '@db/schemas/music'
import { safeAnimeFloor } from '@anime/repositories/parental-floor'
import { and, eq, exists, not, notExists, or, type SQL } from 'drizzle-orm'

/** Anime linked to the theme that satisfies `condition`. */
const linkedAnime = (condition: SQL) =>
  db
    .select({ one: animeMusic.musicId })
    .from(animeMusic)
    .innerJoin(anime, eq(anime.malId, animeMusic.animeId))
    .where(and(eq(animeMusic.musicId, music.id), condition))

/**
 * Keeps a theme unless **every** anime it belongs to is adult.
 *
 * @remarks
 * A theme shared with at least one non-adult (or unrated) anime stays visible;
 * a theme with no anime link at all is not an adult theme either.
 */
export const safeMusicFilter = (): SQL =>
  or(
    notExists(linkedAnime(not(safeAnimeFloor(anime.malId, anime.rating)))),
    exists(linkedAnime(safeAnimeFloor(anime.malId, anime.rating)))
  ) as SQL

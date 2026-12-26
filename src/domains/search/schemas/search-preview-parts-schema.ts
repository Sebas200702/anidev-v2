/**
 * Per-catalog payload schemas of the quick-search preview endpoint.
 *
 * @module domains/search/schemas/search-preview-parts-schema
 * @see {@link searchPreviewSchema} for the discriminated union
 */
import { z } from 'zod'

const id = z.number().int()
const count = z.number().int().nonnegative()
const text = z.string().nullable()

/** A linked work with its poster (anime) or cover (manga). */
export const workSchema = z.object({
  malId: id,
  title: z.string(),
  imageUrl: z.string(),
})

/** A playable song of an artist. */
export const songSchema = z.object({
  id,
  title: z.string(),
  typeCode: z.string(),
  animeTitle: text,
  coverUrl: z.string(),
  audioUrl: z.string(),
})

/** Anime preview extras: synopsis, genres, airing and source facts. */
export const animePreviewSchema = z.object({
  type: z.literal('anime'),
  imageUrl: z.string(),
  synopsis: text,
  genres: z.array(z.string()),
  titleJapanese: text,
  duration: text,
  airedFrom: text,
  airedTo: text,
  broadcastDay: text,
  source: text,
  rating: text,
  scoredBy: z.number().int().nullable(),
})

/** Manga preview extras: synopsis, genres, authors, run and anime adaptation. */
export const mangaPreviewSchema = z.object({
  type: z.literal('manga'),
  imageUrl: z.string(),
  synopsis: text,
  genres: z.array(z.string()),
  authors: z.array(z.string()),
  publishedFrom: text,
  publishedTo: text,
  members: z.number().int().nullable(),
  popularityRank: z.number().int().nullable(),
  adaptation: workSchema.nullable(),
})

/** Song preview extras: anime, sequence, streams and more songs by the artist. */
export const musicPreviewSchema = z.object({
  type: z.literal('music'),
  imageUrl: z.string(),
  typeCode: z.string(),
  anime: z.object({ malId: id, title: z.string() }).nullable(),
  sequence: z.number().int().nullable(),
  episodes: text,
  streams: z.array(z.object({ provider: z.string(), url: z.string() })),
  artist: z.object({ id, name: z.string() }).nullable(),
  moreByArtist: z.array(songSchema),
})

/** Character preview extras: voice cast and anime appearances. */
export const characterPreviewSchema = z.object({
  type: z.literal('characters'),
  imageUrl: z.string(),
  voiceCast: z.array(
    z.object({ staffId: id, name: z.string(), language: z.string() })
  ),
  appearances: z.array(workSchema),
})

/** Artist preview extras: OP/ED counts and top songs. */
export const artistPreviewSchema = z.object({
  type: z.literal('artists'),
  imageUrl: text,
  opCount: count,
  edCount: count,
  topSongs: z.array(songSchema),
})

/** Staff preview extras: kanji name, credit counts, dub languages and known roles. */
export const staffPreviewSchema = z.object({
  type: z.literal('staff'),
  imageUrl: z.string(),
  kanji: text,
  voiceRoles: count,
  credits: count,
  birthday: text,
  languages: z.array(z.string()),
  knownFor: z.array(
    z.object({
      characterId: id,
      character: z.string(),
      imageUrl: z.string(),
      animeTitle: text,
    })
  ),
})

/** Studio preview extras: about text, founding and notable works. */
export const studioPreviewSchema = z.object({
  type: z.literal('studios'),
  about: text,
  established: text,
  studioWorks: count,
  notableWorks: z.array(workSchema),
})

/** Magazine preview extras: run counts by status and top serialized manga. */
export const magazinePreviewSchema = z.object({
  type: z.literal('magazines'),
  works: count,
  publishing: count,
  finished: count,
  hiatus: count,
  firstYear: z.number().int().nullable(),
  topManga: z.array(workSchema),
})

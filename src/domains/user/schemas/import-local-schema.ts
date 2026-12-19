/**
 * Request shape of `POST /api/user/import-local`.
 *
 * @module domains/user/schemas/import-local-schema
 * @remarks
 * The device's guest progress, uploaded once when its anonymous user is
 * created. Bounded (200 + 200) and `strict`: the user comes from the session,
 * never from the body. `updatedAt` is epoch milliseconds (what the local
 * stores keep) or an ISO string, and becomes a `Date`.
 */
import { z } from 'zod'
import { mangaProgressFields } from './manga-progress-schema'

/** Most items of each kind per request. */
export const IMPORT_LOCAL_MAX_ITEMS = 200

const MAX_EPOCH_MS = 8_640_000_000_000_000

const updatedAtSchema = z
  .union([
    z.number().int().positive().max(MAX_EPOCH_MS),
    z.iso.datetime({ offset: true }),
  ])
  .transform((value) => new Date(value))

const importedEpisodeSchema = z
  .object({
    animeId: z.number().int().positive().max(2_147_483_647),
    episodeNumber: z.number().int().positive().max(2_147_483_647),
    seconds: z.number().int().min(0).max(2_147_483_647),
    duration: z.number().int().min(0).max(2_147_483_647).optional(),
    updatedAt: updatedAtSchema,
  })
  .strict()

const importedMangaSchema = z
  .object({
    mangaId: mangaProgressFields.mangaId,
    // The database needs both; an entry without them is skipped, not refused.
    source: mangaProgressFields.source.optional(),
    chapterId: mangaProgressFields.chapterId.optional(),
    chapterNumber: mangaProgressFields.chapterNumber,
    page: mangaProgressFields.page,
    pageCount: mangaProgressFields.pageCount.optional(),
    updatedAt: updatedAtSchema,
  })
  .strict()
  .refine(
    (entry) =>
      entry.pageCount === undefined ||
      entry.pageCount === 0 ||
      entry.page < entry.pageCount,
    { message: 'page must be lower than pageCount', path: ['page'] }
  )

export const importLocalBodySchema = z
  .object({
    episodes: z
      .array(importedEpisodeSchema)
      .max(IMPORT_LOCAL_MAX_ITEMS)
      .default([]),
    manga: z.array(importedMangaSchema).max(IMPORT_LOCAL_MAX_ITEMS).default([]),
  })
  .strict()

export const importLocalRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: importLocalBodySchema,
})

export type ImportLocalBody = z.infer<typeof importLocalBodySchema>
export type ImportedEpisode = ImportLocalBody['episodes'][number]
export type ImportedManga = ImportLocalBody['manga'][number]

/**
 * Zod schemas for printed-media (manga) API payloads.
 *
 * @module domains/manga/schemas
 */
import { z } from 'zod'
import { queryNumber } from '@shared/schemas/query-schema'
import { refineRange } from '@shared/schemas/range-refinement'
import { mediaUrlSchema } from '@media/schemas'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import {
  isMagazineIdsInRange,
  MAGAZINE_IDS_PATTERN,
  MANGA_FILTER_TEXT_MAX_LENGTH,
} from '@manga/constants'

/** Whitelisted sort fields for the printed-media list. */
export const mangaSortFields = ['score', 'year', 'title', 'popularity'] as const

/**
 * Validates a compact printed-media card shown in list and grid views.
 *
 * @remarks
 * | Field | Rule |
 * |-------|------|
 * | `malId` | `z.number()` |
 * | `title` | `z.string()` |
 * | `type` | `z.string()` — `manga`, `novel`, `one_shot`, … |
 * | `year` | `z.number()` |
 * | `status` | `z.string()` |
 * | `score` | `z.number().nullable()` |
 * | `chapters` | `z.number().nullable()` |
 * | `imageUrl` / `smallImageUrl` | `mediaUrlSchema` |
 */
export const mangaCardSchema = z.object({
  malId: z.number(),
  title: z.string(),
  titleEnglish: z.string().nullable().optional(),
  titleJapanese: z.string().nullable().optional(),
  type: z.string(),
  year: z.number(),
  status: z.string(),
  score: z.number().nullable(),
  chapters: z.number().nullable(),
  imageUrl: mediaUrlSchema,
  smallImageUrl: mediaUrlSchema,
  altImageText: z.string(),
})

/** Free-text filter value, capped so it cannot blow up cache keys. */
const filterTextSchema = z.string().max(MANGA_FILTER_TEXT_MAX_LENGTH)

/**
 * **Request query schema** — raw query parameters for printed-media lists.
 *
 * @remarks
 * | Field | Validation |
 * |-------|------------|
 * | `page` | `z.coerce.number().int().min(1).max(10_000).default(1)` |
 * | `limit` | `z.coerce.number().int().min(1).max(100).default(10)` |
 * | `type` | optional string (`manga`, `novel`, `one_shot`, …) |
 * | `genre` / `theme` / `demographic` | optional string |
 * | `status` | optional string |
 * | `year` | `z.coerce.number().int().min(1900).max(current year).optional()` |
 * | `yearFrom` / `yearTo` | same bounds as `year`; inclusive era range, `yearFrom` ≤ `yearTo` |
 * | `query` | optional free-text search term |
 * | `scoreMin` / `scoreMax` | `z.coerce.number().min(0).max(10).optional()` |
 * | `magazine` | optional comma list of serialization-magazine MAL ids (`83,1234`) |
 * | `sort` | optional enum `score \| year \| title \| popularity` (unset with a `query`: closest title first) |
 * | `order` | optional enum `asc \| desc` |
 */
const scoreBoundSchema = z.coerce.number().min(0).max(10)

/** Publication year accepted by `year`, `yearFrom` and `yearTo`. */
const yearSchema = z.coerce
  .number()
  .int()
  .min(1900)
  .max(new Date().getFullYear())

export const mangaFiltersParamsSchema = z.object({
  page: queryNumber(z.coerce.number().int().min(1).max(10_000).default(1)),
  limit: queryNumber(z.coerce.number().int().min(1).max(100).default(10)),
  type: filterTextSchema.optional(),
  genre: filterTextSchema.optional(),
  theme: filterTextSchema.optional(),
  demographic: filterTextSchema.optional(),
  status: filterTextSchema.optional(),
  year: queryNumber(yearSchema.optional()),
  yearFrom: queryNumber(yearSchema.optional()),
  yearTo: queryNumber(yearSchema.optional()),
  query: filterTextSchema.trim().optional(),
  scoreMin: queryNumber(scoreBoundSchema.optional()),
  scoreMax: queryNumber(scoreBoundSchema.optional()),
  magazine: z
    .string()
    .regex(MAGAZINE_IDS_PATTERN)
    .refine(isMagazineIdsInRange, 'magazine id exceeds the int32 range')
    .optional(),
  sort: z.enum(mangaSortFields).optional(),
  order: z.enum(['asc', 'desc']).optional(),
})

/**
 * Boundary refinement applied to the raw query at the request edge:
 * `scoreMin` MUST be ≤ `scoreMax` and `yearFrom` ≤ `yearTo` when both are
 * present.
 *
 * @remarks
 * Kept off {@link mangaFiltersParamsSchema} so that schema stays a plain
 * `ZodObject` extendable by {@link mangaFiltersSchema}.
 */
const refinedFiltersQuerySchema = mangaFiltersParamsSchema.superRefine(
  (value, ctx) => {
    refineRange(value, ctx, 'scoreMin', 'scoreMax')
    refineRange(value, ctx, 'yearFrom', 'yearTo')
  }
)

/**
 * **Normalized filters** — after mapping; used by repositories and cache keys.
 */
export const mangaFiltersSchema = mangaFiltersParamsSchema.extend({
  type: z.array(z.string()).optional(),
  genre: z.array(z.string()).optional(),
  theme: z.array(z.string()).optional(),
  demographic: z.array(z.string()).optional(),
  status: z.array(z.string()).optional(),
  /** Serialization magazines (MAL producer ids); a work matches ANY of them. */
  magazine: z.array(z.number().int().positive()).optional(),
  /** Server-derived producer scope (`/api/producers/:id/manga`; never a client query param). */
  producerId: z.number().int().positive().optional(),
  /** Server-derived parental variant (never a client query param). */
  parentalVariant: z.enum(['safe', 'full']).optional(),
})

/**
 * **Request schema** for printed-media list routes (`GET /api/manga`).
 *
 * @remarks Mirrors the anime list schema: the query is validated with the
 * filter params and the route receives `validated.query`.
 */
export const mangaListRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: refinedFiltersQuerySchema,
  body: z.unknown().optional(),
})

/** **Response schema** — `{ data: MangaCard[] }` envelope. */
export const mangaListResponseSchema = createApiResponseSchema(
  z.array(mangaCardSchema)
)

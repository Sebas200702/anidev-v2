/**
 * Request and response schemas for `POST /api/user/lists/import`.
 *
 * @module domains/user/schemas/list-import-schema
 */
import { z } from 'zod'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { LIST_IMPORT_PROVIDERS } from '@user/constants'

/** Public usernames on MAL and AniList: 2-20 letters, digits, `_` or `-`. */
const importUsernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{2,20}$/)

export const listImportRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: z
    .object({
      provider: z.enum(LIST_IMPORT_PROVIDERS),
      username: importUsernameSchema,
    })
    .strict(),
})

export const listImportSummarySchema = z.object({
  provider: z.enum(LIST_IMPORT_PROVIDERS),
  username: z.string(),
  fetched: z.number().int().nonnegative(),
  created: z.number().int().nonnegative(),
  updated: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  unmatched: z.number().int().nonnegative(),
  truncated: z.boolean(),
})

export const listImportResponseSchema = createApiResponseSchema(
  listImportSummarySchema
)

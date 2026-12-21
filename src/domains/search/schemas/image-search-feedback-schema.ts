/**
 * Zod schemas for `POST /api/search/image/feedback` (S14).
 *
 * @module domains/search/schemas/image-search-feedback-schema
 */
import { z } from 'zod'

/** What the user says about an image search result. */
export const imageSearchFeedbackVerdictSchema = z.enum([
  'confirm',
  'reject',
  'correct',
])

/** Validated request (`params` / `query` / `body`) of the feedback route. */
export const imageSearchFeedbackRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({}).optional().default({}),
  body: z
    .object({
      token: z.string().min(1).max(128),
      verdict: imageSearchFeedbackVerdictSchema,
      malId: z.number().int().positive().max(2147483647).optional(),
    })
    .strict()
    .refine((b) => b.verdict !== 'correct' || b.malId !== undefined, {
      message: 'malId is required to correct a result',
      path: ['malId'],
    }),
})

/** Outcome of a recorded feedback. */
export const imageSearchFeedbackResultSchema = z.object({
  verdict: imageSearchFeedbackVerdictSchema,
  /** A correction waits for a second user before it is served. */
  pending: z.boolean(),
})

/** **Response schema** for `POST /api/search/image/feedback`. */
export const imageSearchFeedbackResponseSchema = z.object({
  data: imageSearchFeedbackResultSchema,
  status: z.literal(200),
})

/** Feedback verdict. */
export type ImageSearchFeedbackVerdict = z.infer<
  typeof imageSearchFeedbackVerdictSchema
>

/** Feedback outcome payload. */
export type ImageSearchFeedbackResult = z.infer<
  typeof imageSearchFeedbackResultSchema
>

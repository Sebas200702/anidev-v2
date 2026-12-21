/**
 * Zod schemas of the AnimeTrace API responses.
 *
 * @module domains/search/services/image-search/animetrace-schemas
 */

import { z } from 'zod'

export const modelEntrySchema = z.union([
  z.string(),
  z.object({
    id: z.string().optional(),
    model: z.string().optional(),
    name: z.string().optional(),
    enabled: z.boolean().optional(),
    default: z.boolean().optional(),
  }),
])

export const modelListResponseSchema = z.object({
  code: z.number().optional(),
  message: z.string().optional(),
  data: z.array(modelEntrySchema).optional(),
})

const animeTraceCharacterSchema = z.object({
  work: z.string().default(''),
  character: z.string().default(''),
})

const animeTraceBoxSchema = z.object({
  box: z.array(z.number()).default([]),
  not_confident: z.boolean().optional().default(false),
  character: z.array(animeTraceCharacterSchema).default([]),
})

export const animeTraceSearchResponseSchema = z.object({
  code: z.number().optional(),
  message: z.string().optional(),
  data: z.array(animeTraceBoxSchema).optional(),
})

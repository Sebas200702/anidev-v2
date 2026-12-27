/**
 * Read payloads and list filters of the news section.
 *
 * @module domains/news/schemas/news-article-schema
 */
import { NEWS_ENTITY_TYPES, NEWS_STORY_TYPES } from '@db/schemas/news-story'
import { int32IdSchema, queryNumber } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { NEWS_TABS } from '@news/utils/news-tabs'
import { newsBodySchema } from './news-body-schema'

const NEWS_TAB_FILTERS = NEWS_TABS.map((tab) => tab.id).filter(
  (id) => id !== 'all'
)

export const newsEntitySchema = z.object({
  type: z.enum(NEWS_ENTITY_TYPES),
  id: z.number().int().positive(),
  isMain: z.boolean(),
})

export const newsSourceSchema = z.object({
  name: z.string(),
  url: z.url(),
})

const summary = {
  id: z.number().int().positive(),
  slug: z.string(),
  title: z.string(),
  standfirst: z.string(),
  language: z.string(),
  type: z.enum(NEWS_STORY_TYPES),
  publishedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  readMinutes: z.number().int().positive(),
}

export const newsCardSchema = z.object({
  ...summary,
  mainEntity: newsEntitySchema.nullable(),
})

export const newsArticleSchema = z.object({
  ...summary,
  composedBy: z.enum(['model', 'template', 'person']),
  body: newsBodySchema,
  entities: z.array(newsEntitySchema),
  sources: z.array(newsSourceSchema),
})

export const newsListFiltersSchema = z
  .object({
    page: queryNumber(z.coerce.number().int().min(1).max(10_000).default(1)),
    limit: queryNumber(z.coerce.number().int().min(1).max(50).default(12)),
    language: z
      .string()
      .regex(/^[a-z]{2}$/)
      .default('en'),
    type: z.enum(NEWS_STORY_TYPES).optional(),
    tab: z.enum(NEWS_TAB_FILTERS).optional(),
    entityType: z.enum(NEWS_ENTITY_TYPES).optional(),
    entityId: queryNumber(int32IdSchema.optional()),
  })
  .refine(
    (value) => Boolean(value.entityType) === Boolean(value.entityId),
    'entityType and entityId go together'
  )

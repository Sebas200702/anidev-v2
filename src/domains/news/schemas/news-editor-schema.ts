/**
 * What an editor may send. Plain text and ids only: no URL, HTML, trailer id,
 * status or approval ever comes from the client.
 *
 * @module domains/news/schemas/news-editor-schema
 */
import { NEWS_ENTITY_TYPES } from '@db/schemas/news-story'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { plainText } from './news-body-schema'

const blockSchema = z.strictObject({
  type: z.enum(['paragraph', 'heading', 'list']),
  /** A list has one item per line. */
  text: plainText(4000),
  /** Index of the block it was in the stored body, to keep its warnings. */
  from: z.number().int().min(0).max(200).optional(),
})

const version = z.string().min(1).max(64)

export const newsContentSchema = z.strictObject({
  title: plainText(200),
  standfirst: plainText(500),
  blocks: z.array(blockSchema).min(1).max(60),
  note: z.union([plainText(1000), z.literal('')]),
  keepTrailer: z.boolean(),
  entry: z
    .strictObject({ type: z.enum(NEWS_ENTITY_TYPES), id: int32IdSchema })
    .nullable(),
  opening: int32IdSchema.nullable(),
  inline: z.array(int32IdSchema).max(2),
  version,
  confirmWarnings: z.boolean().optional(),
})

const id = z.coerce.number().int().positive().max(2_147_483_647)
const query = z.object({})

export const newsSaveRequestSchema = z.object({
  params: z.object({ id }),
  query,
  body: newsContentSchema,
})

const versionOnly = z.strictObject({ version })
const action = <A extends string, B extends z.ZodType>(name: A, body: B) =>
  z.object({
    params: z.object({ id, action: z.literal(name) }),
    query,
    body,
  })

export const newsActionRequestSchema = z.union([
  action('publish', newsContentSchema),
  action('unpublish', versionOnly),
  action('discard', versionOnly),
  action('restore', versionOnly),
  action(
    'rewrite',
    z.strictObject({ version, overwrite: z.boolean().optional() })
  ),
])

export const newsStoryDraftRequestSchema = z.object({
  params: z.object({ storyId: id }),
  query,
  body: z.strictObject({}),
})

export const newsNextDraftsRequestSchema = z.object({
  params: z.object({}),
  query,
  body: z.strictObject({}),
})

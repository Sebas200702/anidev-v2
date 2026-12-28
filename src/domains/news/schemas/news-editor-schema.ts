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
  /** A list has one item per line. */
  text: plainText(4000),
  /** Index in the stored body; the type of the block stays what it was. */
  from: z.number().int().min(0).max(200),
})

const version = z.string().min(1).max(64)

export const newsContentSchema = z.strictObject({
  title: plainText(200),
  /** Empty when it would only repeat the headline. */
  standfirst: plainText(500).or(z.literal('')),
  blocks: z.array(blockSchema).min(1).max(60),
  entry: z
    .strictObject({ type: z.enum(NEWS_ENTITY_TYPES), id: int32IdSchema })
    .nullable(),
  opening: int32IdSchema.nullable(),
  inline: z.array(int32IdSchema).max(4),
  /** Indexes of the `catalog` blocks to take out. */
  removed: z.array(z.number().int().min(0).max(200)).max(5).optional(),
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
/** Publishes the stored article as the queue showed it. */
export const newsPublishSchema = z.strictObject({
  version,
  /** Fingerprint of the sources and links on screen. */
  shown: z.string().regex(/^[0-9a-f]{32}$/),
  confirmWarnings: z.boolean().optional(),
  /** The digest of the open alerts the editor said yes to. */
  acknowledged: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional(),
})
const action = <A extends string, B extends z.ZodType>(name: A, body: B) =>
  z.object({
    params: z.object({ id, action: z.literal(name) }),
    query,
    body,
  })

export const newsActionRequestSchema = z.union([
  action('publish', newsPublishSchema),
  action('unpublish', versionOnly),
  action('discard', versionOnly),
  action('restore', versionOnly),
  action('check', versionOnly),
  action(
    'rewrite',
    z.strictObject({ version, overwrite: z.boolean().optional() })
  ),
])

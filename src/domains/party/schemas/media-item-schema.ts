/**
 * A queue item as the room stores and broadcasts it.
 *
 * @module domains/party/schemas/media-item-schema
 * @remarks
 * Mirrors the player's `MediaItem` (unified-media-player §2.1) without its
 * per-kind payload typing: the server is kind-agnostic and treats `payload` as
 * an opaque, size-capped object. Nothing here may carry a media URL, so every
 * client resolves its own sources from `resourceId`. `artworkUrl` may only be a
 * relative path or a plain `https` URL without a query string or fragment, so a
 * signed image URL cannot be shared either.
 */
import { toStoredMediaUrl } from '@utils/media-revision'
import { z } from 'zod'
import { MAX_ITEM_PAYLOAD_BYTES } from '@party/constants'
import { containsUrl } from '@party/utils/contains-url'

export const PARTY_MEDIA_KINDS = [
  'episode',
  'music',
  'trailer',
  'manga',
] as const

const isPlainArtwork = (value: string) =>
  (value.startsWith('/') && !value.startsWith('//')) ||
  (value.startsWith('https://') && !/[?#]/.test(value))

const payload = z
  .record(z.string(), z.unknown())
  .refine(
    (value) =>
      new TextEncoder().encode(JSON.stringify(value)).length <=
      MAX_ITEM_PAYLOAD_BYTES,
    { message: 'Item payload is too large' }
  )
  .refine((value) => !containsUrl(value), {
    message: 'Item payload must not carry URLs',
  })

const itemShape = z
  .object({
    uid: z.string().min(1).max(64),
    kind: z.enum(PARTY_MEDIA_KINDS),
    resourceId: z.string().min(3).max(128),
    title: z.string().min(1).max(200),
    subtitle: z.string().max(200).optional(),
    artworkUrl: z
      .string()
      .max(2048)
      .refine(isPlainArtwork)
      .overwrite(toStoredMediaUrl)
      .optional(),
    durationSeconds: z.number().finite().min(0).max(1_000_000).optional(),
    transition: z
      .object({
        crossfadeSeconds: z.number().finite().min(0).max(30),
        autoAdvance: z.boolean(),
      })
      .strict()
      .optional(),
    context: z
      .object({
        kind: z.enum(['playlist', 'mix', 'anime', 'search']),
        id: z.string().max(128),
      })
      .strict()
      .optional(),
    /** Lined up by a player, not chosen by anybody. */
    origin: z.literal('auto').optional(),
    payload,
  })
  .strict()

const hasKindPrefix = (item: { resourceId: string; kind: string }) =>
  item.resourceId.startsWith(`${item.kind}:`)
const KIND_PREFIX_ISSUE = {
  message: 'resourceId must start with the item kind',
  path: ['resourceId'],
}

/** An item as a member sends it. */
export const partyMediaItemSchema = itemShape.refine(
  hasKindPrefix,
  KIND_PREFIX_ISSUE
)

/** Longest name and address kept of who queued an item. */
export const ADDER_NAME_MAX = 200
export const ADDER_AVATAR_MAX = 2048

/**
 * An item as the room keeps it: stamped with who queued it. Their name and
 * picture stay with the item, so it still says who after they leave.
 */
export const partyQueueItemSchema = itemShape
  .extend({
    addedBy: z.string().max(128).optional(),
    adder: z
      .object({
        name: z.string().max(ADDER_NAME_MAX),
        avatar: z.string().max(ADDER_AVATAR_MAX).nullable(),
      })
      .strict()
      .optional(),
  })
  .refine(hasKindPrefix, KIND_PREFIX_ISSUE)

export type PartyMediaItem = z.infer<typeof partyMediaItemSchema>
export type PartyQueueItem = z.infer<typeof partyQueueItemSchema>

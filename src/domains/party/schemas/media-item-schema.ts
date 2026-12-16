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

export const partyMediaItemSchema = z
  .object({
    uid: z.string().min(1).max(64),
    kind: z.enum(PARTY_MEDIA_KINDS),
    resourceId: z.string().min(3).max(128),
    title: z.string().min(1).max(200),
    subtitle: z.string().max(200).optional(),
    artworkUrl: z.string().max(2048).refine(isPlainArtwork).optional(),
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
    payload,
  })
  .strict()
  .refine((item) => item.resourceId.startsWith(`${item.kind}:`), {
    message: 'resourceId must start with the item kind',
    path: ['resourceId'],
  })

export type PartyMediaItem = z.infer<typeof partyMediaItemSchema>

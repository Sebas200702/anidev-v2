/**
 * Live playback state of a party room.
 *
 * @module domains/party/schemas/playback-state-schema
 * @remarks
 * Mirrors the player's `PlaybackState`
 * (`{ uid, status, positionAt: { position, wallClock }, rate }`). `status` is
 * an opaque bounded string on purpose: the server only treats `'playing'` as
 * advancing, so the player may add states without a server change. `'loading'`
 * is a new item waiting at its start until people's devices have it.
 *
 * The payload never carries media URLs; every client resolves its own sources.
 * Incoming data is validated strictly.
 */
import { z } from 'zod'

export const partyPlaybackStateSchema = z
  .object({
    /** Queue-instance id of the current item, or `null` when nothing is loaded. */
    uid: z.string().min(1).max(64).nullable(),
    status: z.string().min(1).max(32),
    positionAt: z
      .object({
        /** Position in seconds (page index for manga) at `wallClock`. */
        position: z.number().finite().min(0),
        /** Server epoch milliseconds when `position` was true. */
        wallClock: z.number().int().nonnegative(),
      })
      .strict(),
    rate: z.number().finite().positive().max(16),
  })
  .strict()

export type PartyPlaybackState = z.infer<typeof partyPlaybackStateSchema>

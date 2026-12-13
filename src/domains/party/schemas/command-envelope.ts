/**
 * Fields shared by every room command.
 *
 * @module domains/party/schemas/command-envelope
 * @remarks
 * `actorId` and `issuedAt` are accepted for compatibility with the player's
 * command shape and ignored: the server takes the actor from the session and
 * stamps its own clock.
 */
import { z } from 'zod'

export const commandEnvelope = {
  id: z.string().min(1).max(64),
  baseRevision: z.number().int().nonnegative(),
  actorId: z.string().optional(),
  issuedAt: z.number().optional(),
}

export const MAX_POSITION_SECONDS = 10_000_000

/**
 * Builds complete commands from the bodies callers provide.
 *
 * @module domains/player/commands/envelope
 */
import { LOCAL_ACTOR_ID } from '@player/constants'
import type { PlayerCommand, PlayerCommandBody } from '@player/types'

/** Like {@link PlayerCommandBody}, but `setShuffle` may omit its seed. */
export type CommandInput =
  | Exclude<PlayerCommandBody, { type: 'setShuffle' }>
  | { type: 'setShuffle'; enabled: boolean; seed?: number }

let counter = 0

const createId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${(counter++).toString(36)}`

const resolveBody = (input: CommandInput): PlayerCommandBody =>
  input.type === 'setShuffle'
    ? {
        ...input,
        seed: input.seed ?? Math.floor(Math.random() * 0xffffffff),
      }
    : input

/**
 * Wraps `input` with `{ id, actorId, issuedAt, baseRevision }`.
 *
 * @param baseRevision - Queue revision the issuer currently sees.
 */
export const createCommand = (
  input: CommandInput,
  baseRevision: number
): PlayerCommand => ({
  ...resolveBody(input),
  id: createId(),
  actorId: LOCAL_ACTOR_ID,
  issuedAt: Date.now(),
  baseRevision,
})

/**
 * Serializable commands that mutate the queue.
 *
 * @module domains/player/types/commands
 * @remarks
 * Every command carries `{ id, actorId, issuedAt, baseRevision }` so the same
 * log can later travel over a party-mode WebSocket and be re-applied by an
 * authoritative server running the same reducer.
 */
import type { MediaItem } from './media-item'
import type { RepeatMode } from './queue'

/** Metadata attached to every command. */
interface CommandEnvelope {
  id: string
  actorId: string
  issuedAt: number
  /** Queue revision the issuer saw when it created the command. */
  baseRevision: number
}

/** Command payloads, without the envelope. */
export type PlayerCommandBody =
  | { type: 'enqueue'; item: MediaItem; allowRepeats?: boolean }
  | { type: 'enqueueMany'; items: MediaItem[]; allowRepeats?: boolean }
  | { type: 'playNext'; item: MediaItem; allowRepeats?: boolean }
  | { type: 'playNow'; item: MediaItem }
  | { type: 'remove'; uid: string }
  | { type: 'move'; uid: string; toIndex: number }
  | { type: 'clear' }
  | { type: 'next'; reason: 'user' | 'ended'; wrap?: boolean }
  | { type: 'previous'; positionSeconds: number }
  | { type: 'jumpTo'; uid: string }
  | { type: 'setShuffle'; enabled: boolean; seed: number }
  | { type: 'setRepeat'; mode: RepeatMode }
  | { type: 'restoreHistory'; entries: MediaItem[] }

/** A command ready to be applied or transported. */
export type PlayerCommand = PlayerCommandBody & CommandEnvelope

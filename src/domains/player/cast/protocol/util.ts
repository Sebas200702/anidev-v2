/**
 * The sender's end of the channel. A message the other side cannot read is
 * dropped, never an error: versions can differ during a deploy.
 *
 * @module domains/player/cast/protocol/util
 */
import { PROTOCOL_VERSION, RECEIVER_STATES } from './constants'
import type { ReceiverMessage, SenderDraft } from './types'

export const senderMessage = (draft: SenderDraft) => ({
  v: PROTOCOL_VERSION,
  ...draft,
})

/** The channel carries objects or their JSON; `undefined` when it is neither. */
export const readMessage = (data: unknown): unknown => {
  try {
    return typeof data === 'string' ? JSON.parse(data) : data
  } catch {
    return undefined
  }
}

const PAGE_TURNS = ['next', 'previous', 'chapter'] as const

const isSeconds = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

/**
 * @remarks Checked by hand: this is in the player of every page, and a schema
 * library for two short messages would weigh more than the rest of it.
 */
export const parseReceiverMessage = (
  data: unknown
): ReceiverMessage | undefined => {
  const message = readMessage(data)
  if (typeof message !== 'object' || message === null) return undefined
  const { v, type, state, position, duration } = message as Record<
    string,
    unknown
  >
  if (v !== PROTOCOL_VERSION) return undefined
  if (type === 'next' || type === 'previous') return { v, type }
  if (type === 'ended' || type === 'stay' || type === 'retry')
    return { v, type }
  if (type === 'page') {
    const to = PAGE_TURNS.find(
      (name) => name === (message as { to?: unknown }).to
    )
    return to ? { v, type, to } : undefined
  }
  if (type === 'moved') {
    const { uid } = message as { uid?: unknown }
    return typeof uid === 'string' ? { v, type, uid } : undefined
  }
  const known = RECEIVER_STATES.find((name) => name === state)
  return type === 'state' && known && isSeconds(position) && isSeconds(duration)
    ? { v, type, state: known, position, duration }
    : undefined
}

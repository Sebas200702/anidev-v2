/**
 * Remembers command ids so a retried command is answered, not re-applied.
 *
 * @module domains/party/cache/command-dedupe/store
 * @remarks
 * `reserve` is an atomic `SET NX`, so of two concurrent deliveries of the same
 * id exactly one proceeds. The reservation holds `pending` until `complete`
 * stores the acknowledgement. Uses `redis` directly: a degraded cache must fail
 * loudly here, otherwise a retry could apply a command twice.
 */
import { redis } from '@lib/cache'
import { COMMAND_DEDUPE_TTL_SECONDS } from '@party/constants'
import { partyLiveStateError } from '@party/errors'

export interface CommandAck {
  revision: number
}

const PENDING = 'pending'
const keyFor = (code: string, commandId: string) =>
  `party:room:${code}:command:${commandId}`

const guarded = async <T>(
  operation: string,
  details: unknown,
  run: () => Promise<T>
): Promise<T> => {
  try {
    return await run()
  } catch (error) {
    throw partyLiveStateError(operation, details, error)
  }
}

export const commandDedupeStore = {
  /** `true` when this call won the id; `false` when it was already taken. */
  reserve: (code: string, commandId: string) =>
    guarded('[RESERVE_COMMAND]', { code }, async () => {
      const result = await redis.set(
        keyFor(code, commandId),
        PENDING,
        'EX',
        COMMAND_DEDUPE_TTL_SECONDS,
        'NX'
      )
      return result === 'OK'
    }),

  /** The stored acknowledgement, `'pending'` while in flight, or `undefined`. */
  find: (code: string, commandId: string) =>
    guarded('[FIND_COMMAND]', { code }, async () => {
      const raw = await redis.get(keyFor(code, commandId))
      if (!raw) return undefined
      if (raw === PENDING) return PENDING
      return JSON.parse(raw) as CommandAck
    }),

  /** Records the acknowledgement future retries will receive. */
  complete: (code: string, commandId: string, ack: CommandAck) =>
    guarded('[COMPLETE_COMMAND]', { code }, async () => {
      await redis.set(
        keyFor(code, commandId),
        JSON.stringify(ack),
        'EX',
        COMMAND_DEDUPE_TTL_SECONDS
      )
    }),

  /** Frees the id after a rejected command so the client can retry it. */
  release: (code: string, commandId: string) =>
    guarded('[RELEASE_COMMAND]', { code }, async () => {
      await redis.del(keyFor(code, commandId))
    }),
}

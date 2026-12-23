/**
 * Asks waiting for an answer, each with its own short life.
 *
 * @module domains/party/cache/ask-store/store
 */
import { redis } from '@lib/cache/client'
import { ASK_LIFETIME_SECONDS } from '@party/constants'
import { partyLiveStateError } from '@party/errors'
import { type StoredAsk, storedAskSchema } from '@party/schemas'

const keyFor = (code: string, askId: string) => `party:ask:${code}:${askId}`

const parse = (raw: string | null): StoredAsk | undefined => {
  if (!raw) return undefined
  try {
    return storedAskSchema.safeParse(JSON.parse(raw)).data
  } catch {
    return undefined
  }
}

const guarded = async <T>(
  operation: string,
  code: string,
  run: () => Promise<T>
): Promise<T> => {
  try {
    return await run()
  } catch (error) {
    throw partyLiveStateError(operation, { code }, error)
  }
}

export const askStore = {
  async add(code: string, ask: StoredAsk): Promise<void> {
    await guarded('[ADD_ASK]', code, () =>
      redis.set(
        keyFor(code, ask.id),
        JSON.stringify(ask),
        'EX',
        ASK_LIFETIME_SECONDS
      )
    )
  },

  async find(code: string, askId: string): Promise<StoredAsk | undefined> {
    return guarded('[FIND_ASK]', code, async () =>
      parse(await redis.get(keyFor(code, askId)))
    )
  },

  /** Claims the ask: of several answers at once, only one gets it. */
  async claim(code: string, askId: string): Promise<boolean> {
    return guarded(
      '[CLAIM_ASK]',
      code,
      async () => (await redis.del(keyFor(code, askId))) === 1
    )
  },
}

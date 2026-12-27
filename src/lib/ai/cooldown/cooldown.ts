/**
 * Pause of a provider or of one model after a failure, shared by all app
 * instances.
 *
 * @module lib/ai/cooldown/cooldown
 */
import { storeCommand } from '@lib/ai/errors'
import { redis } from '@lib/cache/client'
import { COOLDOWN_SCRIPT } from './scripts'

/** @param scope - `provider` or `provider/model` */
const cooldownKey = (scope: string): string => `ai:cooldown:${scope}`

export const coolDown = async (scope: string, ms: number): Promise<void> => {
  await storeCommand(() =>
    redis.eval(COOLDOWN_SCRIPT, 1, cooldownKey(scope), Math.ceil(ms))
  )
}

export const isCoolingDown = async (scope: string): Promise<boolean> =>
  (await storeCommand(() => redis.pttl(cooldownKey(scope)))) > 0

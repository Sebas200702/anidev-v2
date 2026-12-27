/**
 * @module lib/ai/runner/rank
 */
import { isCoolingDown } from '@lib/ai/cooldown'
import { type ActiveModel, isNamed } from '@lib/ai/providers'
import { remainingShare } from '@lib/ai/quota'
import type { ModelPreference } from '@lib/ai/types'

/**
 * Models not cooling down: preferred ones first, then the one with most of its
 * quota left.
 */
export const rankModels = async (
  models: ActiveModel[],
  { prefer }: ModelPreference = {},
  maxQuotaShare?: number
): Promise<ActiveModel[]> => {
  const scored = await Promise.all(
    models.map(async (model) => ({
      model,
      isCooling:
        (await isCoolingDown(model.provider)) ||
        (await isCoolingDown(`${model.provider}/${model.model}`)),
      isPreferred: Number(isNamed(model, prefer)),
      share: await remainingShare(model, maxQuotaShare),
    }))
  )
  return scored
    .filter(({ isCooling }) => !isCooling)
    .sort((a, b) => b.isPreferred - a.isPreferred || b.share - a.share)
    .map(({ model }) => model)
}

/**
 * @module lib/ai/runner/rank
 */
import { isCoolingDown } from '@lib/ai/cooldown'
import { type ActiveModel, isNamed } from '@lib/ai/providers'
import { remainingShare } from '@lib/ai/quota'
import type { ModelPreference } from '@lib/ai/types'

/**
 * Models not cooling down: preferred ones first, in the order they are listed,
 * then the one with most of its quota left.
 */
/** Position of the first preference naming the model; last when none does. */
const placeOf = (model: ActiveModel, prefer: string[]): number => {
  const place = prefer.findIndex((id) => isNamed(model, [id]))
  return place === -1 ? prefer.length : place
}

export const rankModels = async (
  models: ActiveModel[],
  { prefer = [] }: ModelPreference = {},
  maxQuotaShare?: number
): Promise<ActiveModel[]> => {
  const scored = await Promise.all(
    models.map(async (model) => ({
      model,
      isCooling:
        (await isCoolingDown(model.provider)) ||
        (await isCoolingDown(`${model.provider}/${model.model}`)),
      place: placeOf(model, prefer),
      share: await remainingShare(model, maxQuotaShare),
    }))
  )
  return scored
    .filter(({ isCooling }) => !isCooling)
    .sort((a, b) => a.place - b.place || b.share - a.share)
    .map(({ model }) => model)
}

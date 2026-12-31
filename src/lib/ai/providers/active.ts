/**
 * @module lib/ai/providers/active
 */
import { env } from '@config/env'
import type { AiModality, ModelPreference } from '@lib/ai/types'
import { PROVIDERS } from './entries'
import type { ActiveModel, ProviderDefinition } from './types'

const read = (name: string): string | undefined =>
  (env as Record<string, unknown>)[name] as string | undefined

const isListed = (variable: string, id: string): boolean =>
  (read(variable) ?? '').split(',').some((item) => item.trim() === id)

const modelsOf = (provider: ProviderDefinition): ActiveModel[] => {
  const apiKey = provider.keyEnv ? read(provider.keyEnv) : undefined
  const account = provider.accountEnv ? read(provider.accountEnv) : ''
  const isConfigured = provider.keyEnv
    ? Boolean(apiKey)
    : isListed('AI_KEYLESS_PROVIDERS', provider.id)
  if (!isConfigured || account === undefined) return []
  if (isListed('AI_PROVIDER_DENYLIST', provider.id)) return []
  return provider.models.map((model) => ({
    provider: provider.id,
    model: model.id,
    modality: model.modality,
    structuredOutput: model.structuredOutput,
    timeZone: provider.timeZone,
    limits: provider.limits,
    modelLimits: model.limits ?? [],
    rates: model.rates,
    tools: model.tools,
    vision: model.vision,
    maxPromptChars: model.maxPromptChars,
    minTimeMs: model.minTimeMs,
    dropsReasoningHistory: provider.dropsReasoningHistory,
    noToolChoice: provider.noToolChoice,
    reasoningTokens: model.reasoningTokens,
    reasoningEffort: model.reasoningEffort,
    direct: model.direct,
    invalidOutputCodes: provider.invalidOutputCodes,
    toolCall400IsInvalidOutput: provider.toolCall400IsInvalidOutput,
    apiKey,
    baseUrl: provider.baseUrl.replace('{account}', account),
  }))
}

/** Every model of the configured providers, whatever their `terms`. */
export const activeModels = (): ActiveModel[] => PROVIDERS.flatMap(modelsOf)

/** Whether a model or its provider is named in the list. */
export const isNamed = (model: ActiveModel, ids: string[] = []): boolean =>
  ids.includes(model.provider) || ids.includes(model.model)

/** Active models that may serve an agent. */
export const eligibleModels = (
  modality: AiModality,
  { exclude }: ModelPreference = {}
): ActiveModel[] =>
  activeModels().filter(
    (model) => model.modality === modality && !isNamed(model, exclude)
  )

/** Whether any model of the modality is configured. */
export const isAiAvailable = (modality: AiModality = 'text'): boolean =>
  eligibleModels(modality).length > 0

/**
 * @module config/env-ai
 *
 * Zod shape of the AI provider keys, merged into `envSchema`. Every key is
 * optional: a provider is active only when its keys are set. A new provider
 * adds its key here only.
 *
 * @property AI_GROQ_API_KEY - Groq API key.
 * @property AI_CLOUDFLARE_ACCOUNT_ID - Cloudflare account id; set together
 *   with `AI_CLOUDFLARE_API_TOKEN`.
 * @property AI_CLOUDFLARE_API_TOKEN - Workers AI API token.
 * @property AI_OPENROUTER_API_KEY - OpenRouter API key.
 * @property AI_GEMINI_API_KEY - Google AI Studio API key.
 * @property AI_ZAI_API_KEY - Z.ai API key.
 * @property AI_REQUESTY_API_KEY - Requesty API key.
 * @property AI_COHERE_API_KEY - Cohere trial API key.
 * @property AI_SAMBANOVA_API_KEY - SambaNova Cloud API key.
 * @property AI_NVIDIA_API_KEY - NVIDIA API catalog key.
 * @property AI_KILO_API_KEY - Kilo Gateway API key.
 * @property AI_PROVIDER_DENYLIST - Comma separated ids of providers not to
 *   use even with their key set.
 * @property AI_KEYLESS_PROVIDERS - Comma separated ids of the providers
 *   without API key to use; they are off otherwise.
 */
import { optionalSecret } from '@config/env-fields'

export const aiEnvShape = {
  AI_GROQ_API_KEY: optionalSecret,
  AI_CLOUDFLARE_ACCOUNT_ID: optionalSecret,
  AI_CLOUDFLARE_API_TOKEN: optionalSecret,
  AI_OPENROUTER_API_KEY: optionalSecret,
  AI_GEMINI_API_KEY: optionalSecret,
  AI_ZAI_API_KEY: optionalSecret,
  AI_REQUESTY_API_KEY: optionalSecret,
  AI_COHERE_API_KEY: optionalSecret,
  AI_SAMBANOVA_API_KEY: optionalSecret,
  AI_NVIDIA_API_KEY: optionalSecret,
  AI_KILO_API_KEY: optionalSecret,
  AI_PROVIDER_DENYLIST: optionalSecret,
  AI_KEYLESS_PROVIDERS: optionalSecret,
}

/** The raw AI variables of an environment, as `env.ts` parses them. */
export const pickAiEnv = (source: Record<string, string | undefined>) =>
  Object.fromEntries(Object.keys(aiEnvShape).map((key) => [key, source[key]]))

/** Cloudflare needs both values or neither. */
export const AI_PAIRED_KEYS = [
  'AI_CLOUDFLARE_ACCOUNT_ID',
  'AI_CLOUDFLARE_API_TOKEN',
] as const

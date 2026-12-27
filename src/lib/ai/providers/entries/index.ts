/**
 * The registry. Order breaks selection ties.
 *
 * @module lib/ai/providers/entries
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'
import { cloudflare } from './cloudflare'
import { groq } from './groq'
import { openrouter } from './openrouter'

export const PROVIDERS: readonly ProviderDefinition[] = [
  groq,
  cloudflare,
  openrouter,
]

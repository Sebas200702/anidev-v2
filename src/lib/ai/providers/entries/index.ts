/**
 * The registry. Order breaks selection ties.
 *
 * @module lib/ai/providers/entries
 */
import type { ProviderDefinition } from '@lib/ai/providers/types'
import { cloudflare } from './cloudflare'
import { cohere } from './cohere'
import { gemini } from './gemini'
import { groq } from './groq'
import { kilo } from './kilo'
import { nvidia } from './nvidia'
import { openrouter } from './openrouter'
import { ovhcloud } from './ovhcloud'
import { requesty } from './requesty'
import { sambanova } from './sambanova'
import { zai } from './zai'

export const PROVIDERS: readonly ProviderDefinition[] = [
  groq,
  cloudflare,
  openrouter,
  gemini,
  zai,
  requesty,
  cohere,
  sambanova,
  nvidia,
  kilo,
  ovhcloud,
]

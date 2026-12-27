/**
 * Picks which of the offered catalog entries an image belongs to.
 *
 * @module domains/ai/agents/anime-entry-match/agent
 */
import type { AiImage, RunOptions } from '@lib/ai'
import { defineAgent } from '@ai/agents/define-agent'
import { IMAGE_AGENT_LIMITS, IMAGE_AGENT_MODELS } from '@ai/agents/image-limits'
import { z } from 'zod'
import {
  ENTRY_MATCH_INSTRUCTIONS,
  ENTRY_MATCH_REQUEST,
  entryMatchParts,
} from './prompt'
import { entryMatchSchema } from './schema'
import type { EntryCandidate } from './types'

const agent = defineAgent({
  name: 'anime-entry-match',
  instructions: ENTRY_MATCH_INSTRUCTIONS,
  inputSchema: z.string(),
  outputSchema: entryMatchSchema,
  modality: 'vision',
  models: IMAGE_AGENT_MODELS,
  limits: IMAGE_AGENT_LIMITS,
})

export const matchAnimeEntry = (
  query: AiImage,
  candidates: readonly EntryCandidate[],
  options?: RunOptions
) =>
  agent.run(ENTRY_MATCH_REQUEST, {
    ...options,
    images: entryMatchParts(query, candidates),
  })

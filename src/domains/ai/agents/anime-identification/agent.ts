/**
 * Names the anime entry of one image, from the model's own knowledge.
 *
 * @module domains/ai/agents/anime-identification/agent
 */
import { type AiImage, isAiAvailable, type RunOptions } from '@lib/ai'
import { defineAgent } from '@ai/agents/define-agent'
import { IMAGE_AGENT_LIMITS, IMAGE_AGENT_MODELS } from '@ai/agents/image-limits'
import { z } from 'zod'
import { IDENTIFICATION_INSTRUCTIONS, IDENTIFICATION_REQUEST } from './prompt'
import { animeIdentificationSchema } from './schema'

const agent = defineAgent({
  name: 'anime-identification',
  instructions: IDENTIFICATION_INSTRUCTIONS,
  inputSchema: z.string(),
  outputSchema: animeIdentificationSchema,
  modality: 'vision',
  models: IMAGE_AGENT_MODELS,
  limits: IMAGE_AGENT_LIMITS,
})

export const identifyAnime = (image: AiImage, options?: RunOptions) =>
  agent.run(IDENTIFICATION_REQUEST, { ...options, images: [image] })

/** Whether any provider can read an image. */
export const isImageAgentAvailable = (): boolean => isAiAvailable('vision')

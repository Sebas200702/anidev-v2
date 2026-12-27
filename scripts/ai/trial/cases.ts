/** The trial's tasks: structured answer, image, and a tool conversation. */
import {
  IDENTIFICATION_INSTRUCTIONS as identifyInstructions,
  IDENTIFICATION_REQUEST as identifyRequest,
} from '@ai/agents/anime-identification/prompt'
import { animeIdentificationSchema as identifySchema } from '@ai/agents/anime-identification/schema'
import type { TextTask } from '@lib/ai/executors'
import { dataBlock } from '@lib/ai/sanitize'
import { downscaleForLlm } from '@search/services/image-search/normalize-image'
import { z } from 'zod'

export const structuredTask: TextTask<unknown> = {
  instructions: 'Answer the question.',
  prompt: 'What is the capital of Japan?',
  schema: z.object({ capital: z.string(), country: z.string() }),
  maxOutputTokens: 100,
}

export const visionTask = async (path: string): Promise<TextTask<unknown>> => {
  const bytes = new Uint8Array(await Bun.file(path).arrayBuffer())
  const small = await downscaleForLlm({ bytes, mimeType: 'image/jpeg' })
  if (!small?.bytes) throw new Error(`Image cannot be read: ${path}`)
  return {
    instructions: identifyInstructions,
    prompt: identifyRequest,
    schema: identifySchema,
    maxOutputTokens: 1024,
    images: [{ bytes: small.bytes, mediaType: 'image/jpeg' }],
  }
}

export const toolTask = (calls: string[]): TextTask<unknown> => ({
  instructions:
    'Use the tool to look up the anime before answering. Never guess.',
  prompt: 'What is the archive code of the anime with id 41?',
  schema: z.object({ code: z.string() }),
  maxOutputTokens: 300,
  maxSteps: 2,
  tools: [
    {
      name: 'anime_archive_code',
      description: 'Archive code of an anime by its numeric id.',
      inputSchema: {
        type: 'object',
        properties: { id: { type: 'integer' } },
        required: ['id'],
        additionalProperties: false,
      },
      call: async (input) => {
        calls.push(JSON.stringify(input))
        return dataBlock('anime_archive_code', { code: 'KESTREL-7Q' })
      },
    },
  ],
})

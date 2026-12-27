/**
 * One validated text job, independent of the model that will serve it.
 *
 * @module lib/ai/executors/text-task
 */
import { z } from 'zod'
import type { AiImagePart } from '@lib/ai/types'

export interface TextTask<T> {
  instructions: string
  prompt: string
  schema: z.ZodType<T>
  maxOutputTokens: number
  /** Sent after the prompt, in order; vision tasks only. */
  images?: readonly AiImagePart[]
}

export const jsonSchemaText = (schema: z.ZodType): string =>
  JSON.stringify(
    z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' })
  )

/** What a model without JSON schema support reads as instructions. */
export const jsonInstructions = <T>(task: TextTask<T>): string =>
  `${task.instructions}\n\nReply with only one JSON value, no prose, matching this JSON Schema:\n${jsonSchemaText(task.schema)}`

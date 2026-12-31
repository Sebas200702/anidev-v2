/**
 * One validated text job, independent of the model that will serve it.
 *
 * @module lib/ai/executors/text-task
 */
import { z } from 'zod'
import type { AiImagePart, AiTool } from '@lib/ai/types'

export interface TextTask<T> {
  instructions: string
  prompt: string
  schema: z.ZodType<T>
  maxOutputTokens: number
  /** Sent after the prompt, in order; vision tasks only. */
  images?: readonly AiImagePart[]
  /** Lookups the model may ask for; only models with tool support. */
  tools?: readonly AiTool[]
  /** Model requests one answer may take when it has tools. */
  maxSteps?: number
  /** No reasoning and JSON mode, where the model's entry says how. */
  direct?: boolean
}

export const jsonSchemaText = (schema: z.ZodType): string =>
  JSON.stringify(
    z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' })
  )

/** What a model without JSON schema support reads as instructions. */
export const jsonInstructions = <T>(task: TextTask<T>): string =>
  `${task.instructions}\n\nReply with only one JSON value, no prose, matching this JSON Schema:\n${jsonSchemaText(task.schema)}`

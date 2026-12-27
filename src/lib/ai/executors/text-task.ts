/**
 * One validated text job, independent of the model that will serve it.
 *
 * @module lib/ai/executors/text-task
 */
import { z } from 'zod'

export interface TextTask<T> {
  instructions: string
  prompt: string
  schema: z.ZodType<T>
  maxOutputTokens: number
}

export const jsonSchemaText = (schema: z.ZodType): string =>
  JSON.stringify(
    z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' })
  )

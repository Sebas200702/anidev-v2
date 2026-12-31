/**
 * Reads the answer of a model that was asked for JSON in its instructions.
 *
 * @module lib/ai/executors/parse-output
 */
import type { z } from 'zod'

const parseJsonText = (text: string): unknown => {
  // Some models write their reasoning in the answer.
  const told = text.replace(/^\s*<think>[\s\S]*?<\/think>/, '')
  const body = told.trim().replace(/^```(?:json)?|```$/g, '')
  try {
    return JSON.parse(body)
  } catch {
    return undefined
  }
}

/** A refine or transform that throws is output that does not match. */
export const parseOutput = async <T>(schema: z.ZodType<T>, text: string) => {
  try {
    return await schema.safeParseAsync(parseJsonText(text))
  } catch {
    return { success: false as const }
  }
}

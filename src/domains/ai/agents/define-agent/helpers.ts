/**
 * @module domains/ai/agents/define-agent/helpers
 */
import type { z } from 'zod'

/** `undefined` for invalid input, a throwing schema included. */
export const promptOf = async (schema: z.ZodType, input: unknown) => {
  try {
    const parsed = await schema.safeParseAsync(input)
    return parsed.success ? JSON.stringify(parsed.data) : undefined
  } catch {
    return undefined
  }
}

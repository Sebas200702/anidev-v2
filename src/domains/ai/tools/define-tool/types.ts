/**
 * @module domains/ai/tools/define-tool/types
 */
import type { z } from 'zod'

export interface ToolDefinition<I extends z.ZodType, O extends z.ZodType> {
  /** What the model calls: letters, digits, `_` and `-`. */
  name: string
  /** Tells the model when to use it. */
  description: string
  /** The model's input is untrusted: cap every number, string and list. */
  inputSchema: I
  /**
   * The only fields the model may see. `z.object` all the way down; a field
   * pages fill with a placeholder must be nullable.
   */
  outputSchema: O
  /** Shows the result as short lines instead of JSON, for fewer tokens. */
  toLines?: (output: z.output<O>) => string[]
  /** Reads through a domain service; never writes. */
  run: (input: z.output<I>) => Promise<unknown>
  /**
   * Fields, at any depth, where the service writes 0 for unknown; they are
   * shown as null. Other zeroes are facts.
   */
  zeroMeansUnknown?: readonly string[]
  /** Longest one call is waited for; 5 s by default. */
  timeoutMs?: number
}

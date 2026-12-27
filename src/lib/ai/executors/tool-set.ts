/**
 * Our tools as SDK tools.
 *
 * @module lib/ai/executors/tool-set
 */
import { jsonSchema, tool, type ToolSet } from 'ai'
import { dataBlock } from '@lib/ai/sanitize'
import type { AiTool } from '@lib/ai/types'

/** Calls one answer may make, per step it may take. */
const CALLS_PER_STEP = 2

export const toolSet = (
  tools: readonly AiTool[],
  maxSteps: number,
  signal: AbortSignal
): ToolSet => {
  let left = maxSteps * CALLS_PER_STEP
  return Object.fromEntries(
    tools.map(({ name, description, inputSchema, call }) => [
      name,
      tool({
        description,
        // No `validate`: the tool validates and answers its own short error.
        inputSchema: jsonSchema(inputSchema),
        execute: async (input: unknown) =>
          left-- > 0
            ? call(input, { signal })
            : dataBlock(name, { error: 'too-many-calls' }),
      }),
    ])
  )
}

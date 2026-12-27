/**
 * A read-only lookup a model may ask for, over a service of another domain.
 *
 * @module domains/ai/tools/define-tool/tool
 */
import type { AiTool } from '@lib/ai'
// The leaf: the engine's index also loads env and the quota store.
import { cleanDeep, dataBlock } from '@lib/ai/sanitize'
import { DomainError } from '@shared/errors/domain-error'
import { logger } from '@utils/logger-util'
import { z } from 'zod'
import { lineBlock } from '@ai/tools/line-block'
import { dropPlaceholders } from './prepare'
import { assertAllowList } from './strict'
import type { ToolDefinition } from './types'
import { untilAborted } from './until-aborted'

/** Longest result a model is shown, in characters. */
const MAX_RESULT_LENGTH = 8000
const DEFAULT_TIMEOUT_MS = 5000

const errorCode = (name: string, error: unknown) => {
  if (error instanceof DomainError && error.code.endsWith('_NOT_FOUND')) {
    return 'not-found'
  }
  // Only the name: messages may hold queries or rows.
  const kind = error instanceof Error ? error.name : typeof error
  logger.warn({ tool: name, error: kind }, 'AI tool failed')
  return 'unavailable'
}

/**
 * @returns The tool. Its answer is a marked data block holding only the fields
 *   of `outputSchema`, or `{ error }`; it never throws.
 * @throws When `outputSchema` is not a strict allow list
 * @example
 * ```typescript
 * export const animeByIdTool = defineTool({
 *   name: 'anime_by_id',
 *   description: 'Facts of one anime by its MyAnimeList id.',
 *   inputSchema: z.object({ id: z.number().int().positive() }),
 *   outputSchema: z.object({ title: z.string() }),
 *   run: async ({ id }) => (await animeService.getAnimeDetails(id)).value,
 * })
 * ```
 */
export const defineTool = <I extends z.ZodType, O extends z.ZodType>({
  name,
  description,
  inputSchema,
  outputSchema,
  run,
  zeroMeansUnknown,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  toLines,
}: ToolDefinition<I, O>): AiTool => {
  assertAllowList(name, outputSchema)
  const fail = (error: string) => dataBlock(name, { error })
  const replace = dropPlaceholders(zeroMeansUnknown)
  return {
    name,
    description,
    inputSchema: z.toJSONSchema(inputSchema, { io: 'input' }),
    call: async (input, { signal } = {}) => {
      const limit = AbortSignal.timeout(timeoutMs)
      // The run's signal ends the wait when less than the timeout is left.
      const deadline = signal ? AbortSignal.any([signal, limit]) : limit
      try {
        const asked = await inputSchema.safeParseAsync(input)
        if (!asked.success) return fail('invalid-input')
        const found = await untilAborted(run(asked.data), deadline)
        const shown = await outputSchema.safeParseAsync(
          cleanDeep(found, replace)
        )
        if (!shown.success) return fail('invalid-result')
        const block = toLines
          ? lineBlock(name, toLines(shown.data))
          : dataBlock(name, shown.data)
        return block.length > MAX_RESULT_LENGTH ? fail('too-large') : block
      } catch (error) {
        if (error === limit.reason && limit.aborted) return fail('timeout')
        return fail(errorCode(name, error))
      }
    },
  }
}

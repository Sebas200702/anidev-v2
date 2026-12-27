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
import { dropPlaceholders } from './prepare'
import { assertAllowList } from './strict'
import type { ToolDefinition } from './types'

/** Longest result a model is shown, in characters. */
const MAX_RESULT_LENGTH = 8000

const untilAborted = <T>(work: Promise<T>, signal?: AbortSignal) => {
  if (!signal) return work
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(signal.reason)
    if (signal.aborted) return abort()
    signal.addEventListener('abort', abort, { once: true })
    work
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', abort))
  })
}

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
}: ToolDefinition<I, O>): AiTool => {
  assertAllowList(name, outputSchema)
  const fail = (error: string) => dataBlock(name, { error })
  return {
    name,
    description,
    inputSchema: z.toJSONSchema(inputSchema, { io: 'input' }),
    call: async (input, { signal } = {}) => {
      try {
        const asked = await inputSchema.safeParseAsync(input)
        if (!asked.success) return fail('invalid-input')
        const found = await untilAborted(run(asked.data), signal)
        const shown = await outputSchema.safeParseAsync(
          cleanDeep(found, dropPlaceholders)
        )
        if (!shown.success) return fail('invalid-result')
        const block = dataBlock(name, shown.data)
        return block.length > MAX_RESULT_LENGTH ? fail('too-large') : block
      } catch (error) {
        return fail(errorCode(name, error))
      }
    },
  }
}

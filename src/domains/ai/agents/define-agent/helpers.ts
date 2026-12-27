/**
 * @module domains/ai/agents/define-agent/helpers
 */
import {
  type AiImagePart,
  type AiModality,
  type AiTool,
  cleanDeep,
  dataBlock,
} from '@lib/ai'
import type { z } from 'zod'

const MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const isPart = (part: unknown): boolean => {
  if (typeof part === 'string') return true
  const { bytes, mediaType } = (part ?? {}) as Record<string, unknown>
  return (
    bytes instanceof Uint8Array &&
    bytes.byteLength > 0 &&
    MEDIA_TYPES.has(String(mediaType))
  )
}

/** A vision run needs at least one image; other runs take none. */
export const hasValidImages = (
  modality: AiModality,
  images: readonly AiImagePart[] | undefined
): boolean => {
  if (modality !== 'vision') return images === undefined
  return (
    Array.isArray(images) &&
    images.every(isPart) &&
    images.some((part) => typeof part !== 'string')
  )
}

/** External fields follow the rest of the input, each in a data block. */
const textOf = (data: unknown, external: readonly string[]) => {
  if (external.length === 0) return JSON.stringify(data)
  const entries = Object.entries(data as object)
  const rest = entries.filter(([name]) => !external.includes(name))
  const blocks = entries
    .filter(([name, value]) => external.includes(name) && value !== undefined)
    .map(([name, value]) => dataBlock(name, value))
  const own = rest.length ? [JSON.stringify(Object.fromEntries(rest))] : []
  return [...own, ...blocks].join('\n')
}

/** `undefined` for invalid input, a throwing schema included. */
export const promptOf = async (
  schema: z.ZodType,
  input: unknown,
  external: readonly string[] = []
) => {
  try {
    const parsed = await schema.safeParseAsync(input)
    return parsed.success ? textOf(cleanDeep(parsed.data), external) : undefined
  } catch {
    return undefined
  }
}

/** A run passes exactly the tools its agent declares, to text agents only. */
export const hasDeclaredTools = (
  modality: AiModality,
  declared: readonly string[] = [],
  tools: readonly AiTool[] = []
): boolean => {
  const names = tools.map(({ name }) => name)
  return (
    (declared.length === 0 || modality === 'text') &&
    names.length === declared.length &&
    declared.every((name) => names.includes(name))
  )
}

/**
 * @module domains/ai/agents/define-agent/helpers
 */
import {
  type AiImagePart,
  type AiModality,
  type AiTool,
  cleanDeep,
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

/** `undefined` for invalid input, a throwing schema included. */
export const promptOf = async (schema: z.ZodType, input: unknown) => {
  try {
    const parsed = await schema.safeParseAsync(input)
    return parsed.success ? JSON.stringify(cleanDeep(parsed.data)) : undefined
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

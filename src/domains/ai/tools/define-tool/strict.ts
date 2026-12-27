/**
 * @module domains/ai/tools/define-tool/strict
 */
import { z } from 'zod'

/** Whether some node lets through fields or values nobody listed. */
const isOpen = (node: unknown): boolean => {
  if (Array.isArray(node)) return node.some(isOpen)
  if (typeof node !== 'object' || node === null) return false
  const schema = node as Record<string, unknown>
  if (schema.type === 'object' && schema.additionalProperties !== false) {
    return true
  }
  return Object.entries(schema).some(([key, child]) => {
    // Property names are not schema keywords: only their schemas are read.
    if (key === 'properties') {
      return Object.values(child as object).some(
        (item) => Object.keys(item).length === 0 || isOpen(item)
      )
    }
    return isOpen(child)
  })
}

/** @throws When the schema is not a closed list of fields */
export const assertAllowList = (name: string, schema: z.ZodType) => {
  const shown = z.toJSONSchema(schema, {
    io: 'output',
    unrepresentable: 'any',
  })
  if (shown.type !== 'object' || isOpen(shown)) {
    throw new Error(`Tool ${name}: outputSchema must be a strict allow list`)
  }
}

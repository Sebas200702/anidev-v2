/**
 * @module domains/ai/tools/define-tool/strict
 */
import { z } from 'zod'

type Node = Record<string, unknown>

/** A schema without one of these accepts any value. */
const CONSTRAINTS = [
  'type',
  '$ref',
  'const',
  'enum',
  'anyOf',
  'oneOf',
  'allOf',
  'not',
]
/** Keywords holding a schema, or a list of them. */
const NESTED = [
  'items',
  'prefixItems',
  'additionalItems',
  'additionalProperties',
  'anyOf',
  'oneOf',
  'allOf',
]
/** Keywords holding schemas by name. */
const NAMED = ['properties', 'patternProperties', '$defs']

const schemasOf = (node: Node): unknown[] => [
  ...NESTED.flatMap((key) => node[key] ?? []),
  ...NAMED.flatMap((key) => Object.values((node[key] as Node) ?? {})),
]

/** Whether some schema lets through fields or values nobody listed. */
const isOpen = (schema: unknown): boolean => {
  // `false` allows nothing; `true` anything.
  if (typeof schema === 'boolean') return schema
  const node = schema as Node
  if (!CONSTRAINTS.some((key) => key in node)) return true
  if (node.type === 'object' && node.additionalProperties !== false) return true
  return schemasOf(node).some(isOpen)
}

/** @throws When the schema is not a closed list of fields */
export const assertAllowList = (name: string, schema: z.ZodType) => {
  const shown = z.toJSONSchema(schema, {
    io: 'output',
    unrepresentable: 'any',
  }) as Node
  if (shown.type !== 'object' || isOpen(shown)) {
    throw new Error(`Tool ${name}: outputSchema must be a strict allow list`)
  }
}

/**
 * Derives the parameter table of an endpoint from its request Zod schema.
 *
 * @module shared/content/api-docs/derive-params
 * @remarks
 * Walks the schema instead of restating it, so the docs follow the route:
 * add a field to the schema and it appears here. Understands the wrappers the
 * routes use: `optional`, `default`, `nullable`, `preprocess` / `transform`
 * pipes and refinements. Anything it cannot name is reported as `unknown`.
 */
import type { z } from 'zod'
import { checksOf, numberBounds, stringBounds } from './bounds'
import type { ParamDoc, ParamLocation } from './types'

type Node = z.core.$ZodType & {
  def: Record<string, unknown> & { type: string }
}

const asNode = (value: unknown): Node => value as Node

/** Strips `optional` / `default` / `nullable` and tells what they said. */
const unwrap = (schema: Node) => {
  let node = schema
  let required = true
  let defaultValue: unknown
  for (let depth = 0; depth < 8; depth++) {
    const { type } = node.def
    if (type === 'optional' || type === 'nullable' || type === 'default') {
      if (type === 'default') {
        required = false
        defaultValue = node.def.defaultValue
      }
      if (type === 'optional') required = false
      node = asNode(node.def.innerType)
    } else if (type === 'pipe') {
      // `preprocess` keeps the schema on the output side, `transform` on the input.
      const out = asNode(node.def.out)
      node = out.def.type === 'transform' ? asNode(node.def.in) : out
    } else break
  }
  return { node, required, defaultValue }
}

const describeType = (
  node: Node
): Pick<ParamDoc, 'type' | 'constraints' | 'options'> => {
  switch (node.def.type) {
    case 'number': {
      const integer = checksOf(node).some(
        (check) =>
          typeof check.format === 'string' && check.format.includes('int')
      )
      return {
        type: integer ? 'integer' : 'number',
        constraints: numberBounds(node, integer),
      }
    }
    case 'string':
      return { type: 'string', constraints: stringBounds(node) }
    case 'boolean':
      return { type: 'boolean' }
    case 'enum':
      return {
        type: 'enum',
        options: Object.values(node.def.entries as Record<string, string>),
      }
    case 'array': {
      const inner = describeType(unwrap(asNode(node.def.element)).node)
      return { type: `${inner.type}[]` }
    }
    case 'union': {
      const types = (node.def.options as unknown[]).map(
        (option) => describeType(unwrap(asNode(option)).node).type
      )
      return { type: [...new Set(types)].join(' | ') }
    }
    default:
      return { type: 'unknown' }
  }
}

const printable = (value: unknown) =>
  typeof value === 'string' ? value : JSON.stringify(value)

const objectShape = (schema: unknown): Record<string, unknown> => {
  if (!schema) return {}
  const { node } = unwrap(asNode(schema))
  return node.def.type === 'object'
    ? ((node.def.shape as Record<string, unknown>) ?? {})
    : {}
}

const fromObject = (schema: unknown, place: ParamLocation): ParamDoc[] =>
  Object.entries(objectShape(schema)).map(([name, field]) => {
    const { node, required, defaultValue } = unwrap(asNode(field))
    const doc: ParamDoc = {
      name,
      in: place,
      required: place === 'path' ? true : required,
      ...describeType(node),
    }
    if (defaultValue !== undefined) doc.defaultValue = printable(defaultValue)
    return doc
  })

/**
 * Lists the path and query parameters of a `{ params, query, body }` request
 * schema, in declaration order (path first).
 *
 * @param schema - The route's request schema
 * @returns One entry per parameter; the body is ignored (documented routes are `GET`)
 * @example
 * ```typescript
 * deriveParams(getAnimeDetailsSchema) // [{ name: 'malId', in: 'path', ... }]
 * ```
 */
export const deriveParams = (schema: z.ZodType): ParamDoc[] => {
  const shape = objectShape(schema)
  return [
    ...fromObject(shape.params, 'path'),
    ...fromObject(shape.query, 'query'),
  ]
}

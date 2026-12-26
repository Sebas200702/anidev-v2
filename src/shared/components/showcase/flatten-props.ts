/**
 * The resolved props of a playground as table rows.
 *
 * @module shared/components/showcase/flatten-props
 */
import type { ShowcaseProps } from './types'

export interface PropRow {
  name: string
  type: string
  value: string
}

const typeOf = (value: unknown): string => {
  if (value === null) return 'null'
  return Array.isArray(value) ? 'array' : typeof value
}

const print = (value: unknown): string =>
  typeof value === 'string' ? value : (JSON.stringify(value) ?? '')

const isPlainObject = (value: unknown): value is ShowcaseProps =>
  typeOf(value) === 'object' &&
  Object.getPrototypeOf(value) === Object.prototype

/**
 * One row per prop; a plain object is listed field by field under its dot path.
 *
 * @example
 * ```typescript
 * flattenProps({ anime: { malId: 1 } })
 * // [{ name: 'anime.malId', type: 'number', value: '1' }]
 * ```
 */
export const flattenProps = (props: ShowcaseProps): PropRow[] =>
  Object.entries(props).flatMap(([name, value]) =>
    isPlainObject(value)
      ? Object.entries(value).map(([field, inner]) => ({
          name: `${name}.${field}`,
          type: typeOf(inner),
          value: print(inner),
        }))
      : [{ name, type: typeOf(value), value: print(value) }]
  )

/** The loaded value of a control's prop (`anime.status`), as its field shows it. */
export const propText = (props: ShowcaseProps, name: string): string => {
  const value = name
    .split('.')
    .reduce<unknown>(
      (node, key) => (node as ShowcaseProps | undefined)?.[key],
      props
    )
  return value === undefined || value === null ? '' : print(value)
}

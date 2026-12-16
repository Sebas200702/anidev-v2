/**
 * Helpers shared by the JSON-LD builders.
 *
 * @module domains/seo/utils/json-ld/shared/util
 */
import type { JsonLdGraph, JsonLdNode } from './types'

/**
 * Resolves a path (or keeps an absolute URL) against the site base.
 *
 * @returns The absolute URL, or `undefined` for a missing path
 */
export const absoluteUrl = (
  baseUrl: string,
  path: string | null | undefined
): string | undefined => {
  if (path === null || path === undefined) return undefined
  return new URL(path, `${baseUrl.replace(/\/$/, '')}/`).toString()
}

/** `2026-01-31` from an ISO timestamp or date; `undefined` for anything else. */
export const toIsoDate = (value: string | null | undefined) =>
  value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined

/** Alternate names without blanks, duplicates or the main name itself. */
export const uniqueNames = (
  name: string,
  alternates: readonly string[] = []
): string[] =>
  [...new Set(alternates.map((value) => value.trim()))].filter(
    (value) => value && value !== name
  )

const isEmpty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === 'string' && value.trim() === '') ||
  (typeof value === 'number' && !Number.isFinite(value))

const prune = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    const items = value.map(prune).filter((item) => !isEmpty(item))
    return items.length > 0 ? items : undefined
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value)
      .map(([key, item]) => [key, prune(item)] as const)
      .filter(([, item]) => !isEmpty(item))
    const onlyType = entries.every(([key]) => key === '@type')
    return entries.length > 0 && !onlyType
      ? Object.fromEntries(entries)
      : undefined
  }
  return value
}

/** Removes nulls, blanks, empty arrays/objects and nodes left with only `@type`. */
export const pruneJsonLd = <T extends JsonLdNode>(node: T): T =>
  (prune(node) ?? { '@type': node['@type'] }) as T

/** Wraps nodes in one `@graph` document; empty nodes are skipped. */
export const buildJsonLdGraph = (
  nodes: readonly (JsonLdNode | undefined)[]
): JsonLdGraph => ({
  '@context': 'https://schema.org',
  '@graph': nodes
    .filter((node): node is JsonLdNode => node !== undefined)
    .map((node) => prune(node) as JsonLdNode | undefined)
    .filter((node): node is JsonLdNode => node !== undefined),
})

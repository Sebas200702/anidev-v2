/**
 * Deterministic payload-shape fingerprint for the cache version guard.
 *
 * @module lib/cache/__tests__/support/shape-fingerprint
 */
import { createHash } from 'node:crypto'

/** A committed fingerprint row of one cached payload. */
export interface FingerprintEntry {
  version: number
  fingerprint: string
}

const describeShape = (value: unknown): string => {
  if (value === null) return 'null'
  if (Array.isArray(value)) {
    return value.length === 0 ? '[]' : `[${describeShape(value[0])}]`
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    const fields = Object.keys(record)
      .sort()
      .map((key) => `${key}:${describeShape(record[key])}`)
    return `{${fields.join(',')}}`
  }
  return typeof value
}

/**
 * Hashes the key paths and value types of a payload (never its values).
 * Arrays are described by their first element.
 */
export const shapeFingerprint = (payload: unknown): string =>
  createHash('sha256').update(describeShape(payload)).digest('hex').slice(0, 12)

/**
 * Compares one payload with its committed row.
 *
 * @returns An actionable failure message, or `null` when the row is current.
 */
export const checkCacheEntry = (
  name: string,
  currentVersion: number,
  payload: unknown,
  table: Record<string, FingerprintEntry>
): string | null => {
  const row = table[name]
  const actual = shapeFingerprint(payload)
  if (!row) {
    return `Cache payload "${name}" has no row in cache-fingerprints.ts (fingerprint ${actual}). Add { version: ${currentVersion}, fingerprint: '${actual}' }.`
  }
  if (row.fingerprint !== actual) {
    return `Cache payload "${name}" changed shape (fingerprint ${row.fingerprint} → ${actual}). Bump CACHE_VERSIONS.${name} and update its fingerprint in cache-fingerprints.ts.`
  }
  if (row.version !== currentVersion) {
    return `Cache payload "${name}" is at version ${currentVersion} but cache-fingerprints.ts records ${row.version}. Update its row to { version: ${currentVersion}, fingerprint: '${actual}' }.`
  }
  return null
}

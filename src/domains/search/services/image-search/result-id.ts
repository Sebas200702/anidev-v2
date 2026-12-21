/**
 * Result id of the image search page (S26): `<mode>-<sha256 hex>`, e.g.
 * `auto-3f2a…` (64 lowercase hex chars). The hash is the SHA-256 of the raw
 * input (bytes, else URL). Mode names never contain `-`, so the first `-`
 * splits the id unambiguously.
 *
 * @module domains/search/services/image-search/result-id
 */

import { createHash } from 'node:crypto'
import {
  type ImageSearchMode,
  imageSearchModeSchema,
} from '@search/schemas/image-search-schema'
import type { ImageInput } from './types'

const RESULT_ID_RE = /^([a-z_]+)-([0-9a-f]{64})$/

/** Mode and input hash decoded from a result id. */
export type ParsedResultId = { mode: ImageSearchMode; hash: string }

/** Builds `<mode>-<sha256 hex>`; `null` for empty input. */
export function buildResultId(
  mode: ImageSearchMode,
  input: ImageInput
): string | null {
  const hash = createHash('sha256')
  if (input.bytes && input.bytes.byteLength > 0) hash.update(input.bytes)
  else if (input.url) hash.update(input.url)
  else return null
  return `${mode}-${hash.digest('hex')}`
}

/** Strictly parses a result id; `null` when malformed or of an unknown mode. */
export function parseResultId(id: string): ParsedResultId | null {
  const match = RESULT_ID_RE.exec(id)
  if (!match) return null
  const mode = imageSearchModeSchema.safeParse(match[1])
  return mode.success ? { mode: mode.data, hash: match[2] } : null
}

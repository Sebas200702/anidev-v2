/**
 * Catch-all path parsing for `/api/stream` (manifest, `full` variant and
 * rewritten sub-request shapes).
 *
 * @module domains/streaming/services/streaming/parse-path
 */
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { STREAM_KINDS } from '@streaming/constants'
import { SOURCE_REF_PATTERN } from '@streaming/source-ref'
import type {
  StreamPathParts,
  StreamProxyKind,
} from '@streaming/types/streaming-types'
import { FULL_VARIANT_SEGMENT } from './constants'

const MANIFEST_SEGMENTS = 3
const FULL_VARIANT_SEGMENTS = 4
const SUB_REQUEST_SEGMENTS = 5
const EXPIRY_PATTERN = /^\d+$/
const HMAC_PATTERN = /^[0-9a-f]{64}$/
const SEALED_BLOB_PATTERN = /^[A-Za-z0-9_-]+$/

export const invalidPath = () =>
  new ValidationError(ErrorCodes.VALIDATION_ERROR, 'Invalid stream path')

/**
 * Parses the catch-all path into its typed parts.
 *
 * @param path - The `[...path]` param (segment-separated)
 * @returns The typed parts; `kind`/`blob` are `null` for the manifest shape
 * @throws {ValidationError} For any shape violation — wrong depth,
 * non-numeric id/expiry, non-64-hex hmac, unknown kind, or non-base64url blob
 */
export const parseStreamPath = (path: string): StreamPathParts => {
  const parts = path.split('/')
  const isManifest = parts.length === MANIFEST_SEGMENTS
  const isSubRequest = parts.length === SUB_REQUEST_SEGMENTS
  const isFull =
    parts.length === FULL_VARIANT_SEGMENTS && parts[3] === FULL_VARIANT_SEGMENT
  if (!isManifest && !isSubRequest && !isFull) throw invalidPath()

  const [sourceId = '', expiry = '', hmac = ''] = parts
  if (
    !SOURCE_REF_PATTERN.test(sourceId) ||
    !EXPIRY_PATTERN.test(expiry) ||
    !HMAC_PATTERN.test(hmac)
  ) {
    throw invalidPath()
  }
  if (isManifest) {
    return { sourceId, expiry, hmac, kind: null, blob: null }
  }
  if (isFull) {
    return { sourceId, expiry, hmac, kind: null, blob: null, variant: 'full' }
  }

  const [kindText = '', blob = ''] = parts.slice(3)
  if (
    !STREAM_KINDS.includes(kindText as StreamProxyKind) ||
    !SEALED_BLOB_PATTERN.test(blob)
  ) {
    throw invalidPath()
  }
  return { sourceId, expiry, hmac, kind: kindText as StreamProxyKind, blob }
}

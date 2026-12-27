/**
 * Ties cached image bytes to the pictures stored for a slot.
 *
 * @module domains/media/services/asset-signature/service
 * @remarks
 * Picture URLs are positional, so the disk key and the `ETag` carry a hash of
 * the stored `src` list: a correction in the database makes new bytes. One
 * entry per entity and media type serves every size, index and width, and is
 * read again after {@link SIGNATURE_FRESH_SECONDS}.
 */
import { readSignatureRows } from './rows'
import {
  digest,
  readEntry,
  readRevision,
  rememberAssetSignature,
} from './store'
import type { SemanticMediaPath } from '@media/types/media-types'
import type { AssetSignature, Entry, SignatureOptions } from './types'

/** Longest a correction waits on the server before new bytes are made. */
const SIGNATURE_FRESH_SECONDS = 300

/** An unknown tag may be a new picture: read again, at most this often. */
const TAG_RECHECK_SECONDS = 30

const isFresh = (known: Entry, revision: number, tag?: string): boolean => {
  if (known.revision < revision) return false
  const isUnknownTag = tag !== undefined && !known.tags.includes(tag)
  const seconds = isUnknownTag ? TAG_RECHECK_SECONDS : SIGNATURE_FRESH_SECONDS
  return Date.now() - known.at < seconds * 1000
}

/**
 * Signature of the stored pictures of a slot.
 *
 * @remarks A slot not seen before (a made-up id is one) is announced through
 * `onRead` first, so the caller can charge or refuse it. When the database
 * cannot be read, the last known signature is returned. A song cover not yet
 * looked up has the empty hash: this never asks an outside service.
 * @param params - Parsed media path
 * @throws {DbError} When the read fails and nothing was ever stored
 * @throws Whatever `onRead` rejects with; nothing is read then
 */
export const getAssetSignature = async (
  params: SemanticMediaPath,
  { tag, isForced, onRead }: SignatureOptions = {}
): Promise<AssetSignature> => {
  const stored = await readEntry(params)
  // An entry written before revisions existed was read at none.
  const known = stored && { ...stored, revision: stored.revision ?? 0 }
  const revision = readRevision(params)
  if (known && !isForced && isFresh(known, revision, tag)) return known
  if (!known || isForced) await onRead?.()
  try {
    const rows = await readSignatureRows(params)
    if (!rows) return known ?? { hash: '', tags: [], revision }
    return await rememberAssetSignature(params, rows, revision)
  } catch (error) {
    if (known) return known
    throw error
  }
}

/** Strong `ETag` of the bytes stored under an optimized-image cache key. */
export const toAssetETag = (cacheKey: string): string => `"${digest(cacheKey)}"`

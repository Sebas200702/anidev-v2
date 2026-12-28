/**
 * The cached signature of a slot.
 *
 * @module domains/media/services/asset-signature/store
 * @remarks One entry per entity and media type serves every size, index and
 * width. Slots without pictures are remembered only briefly, so made-up ids
 * leave nothing behind.
 */
import { createHash } from 'node:crypto'
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheTtl } from '@lib/cache/config'
import { CACHE_VERSIONS } from '@lib/cache/versions'
import {
  MediaType,
  type MediaAsset,
  type SemanticMediaPath,
} from '@media/types/media-types'
import { toPictureTag } from '@media/utils/picture-tag'
import { isUnsafeArtworkUrl } from '@media/utils/unsafe-artwork'
import { getEntityRevision, getOwnEntityRevision } from '@utils/entity-revision'
import { logger } from '@utils/logger-util'
import type { AssetSignature, Entry } from './types'

const EMPTY_TTL_SECONDS = 300

export const digest = (value: string): string =>
  createHash('sha256').update(value).digest('hex').slice(0, 32)

const entryKey = (params: SemanticMediaPath): string => {
  const { entityType, entityId, mediaType, mediaId } = params
  // A volume's index is the volume number: each one has its own cover.
  const volume = mediaType === MediaType.VOLUME ? `:${mediaId ?? 1}` : ''
  return `media:asset:v${CACHE_VERSIONS.mediaAsset}:${entityType}:${entityId}:${mediaType}${volume}`
}

const ignore = (err: unknown): undefined => {
  logger.warn({ err }, 'media signature cache unavailable')
  return undefined
}

export const readEntry = async (
  params: SemanticMediaPath
): Promise<Entry | null | undefined> =>
  await cacheGet<Entry>(entryKey(params))?.catch(ignore)

/** What to read before the rows, so the signature never claims too much. */
export const readRevision = ({
  entityType,
  entityId,
}: SemanticMediaPath): number => getEntityRevision(entityType, entityId) ?? 0

/**
 * Stores and returns the signature of rows just read.
 *
 * @remarks An entity with its own revision has it in the hash: a correction
 * that keeps every `src` and size still makes new bytes.
 * @param revision - From {@link readRevision}, taken before reading `rows`
 */
export const rememberAssetSignature = async (
  params: SemanticMediaPath,
  rows: MediaAsset[],
  revision: number
): Promise<AssetSignature> => {
  const { entityType, entityId } = params
  const own = getOwnEntityRevision(entityType, entityId)
  const shown = rows.filter(({ src }) => !isUnsafeArtworkUrl(src))
  const isBlocked =
    rows.length > 0 && shown.length === 0 ? { isBlocked: true as const } : {}
  const pictures = shown.map(({ src, size }) => [src, size])
  const hash = digest(JSON.stringify(own ? [own, pictures] : pictures))
  const tags = shown.map(({ src }) => toPictureTag(src))
  const signature = { hash, tags, revision, ...isBlocked }
  const entry = { ...signature, at: Date.now() }
  await cacheSet<Entry>(entryKey(params), entry, {
    ttlSeconds: rows.length ? CacheTtl.VeryLong : EMPTY_TTL_SECONDS,
  })?.catch(ignore)
  return signature
}

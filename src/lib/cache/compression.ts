/**
 * @module lib/cache/compression
 *
 * zstd for the few cached values that are megabytes of repeated JSON.
 *
 * @remarks
 * A compressed value is `zstd:<base64>`; JSON never starts that way, so plain
 * values stay readable. A build without this module fails to parse it, which
 * {@link module:lib/cache/cache-primitives} already treats as a miss: safe
 * while old and new containers share one Dragonfly, and on rollback.
 */
import { zstdCompressSync, zstdDecompressSync } from 'node:zlib'

const MARKER = 'zstd:'
/** Smaller values are stored as they are and pay nothing. */
export const COMPRESS_MIN_LENGTH = 64 * 1024
const COMPRESSED_PREFIXES = ['anime:characters:v', 'manga:full:v']

/** The string to store for a serialized value of `key`. */
export const encodeCacheValue = (key: string, json: string): string =>
  json.length >= COMPRESS_MIN_LENGTH &&
  COMPRESSED_PREFIXES.some((prefix) => key.startsWith(prefix))
    ? MARKER + zstdCompressSync(json).toString('base64')
    : json

/**
 * The serialized value of a stored string.
 *
 * @throws When a marked value is corrupt
 */
export const decodeCacheValue = (stored: string): string =>
  stored.startsWith(MARKER)
    ? zstdDecompressSync(
        Buffer.from(stored.slice(MARKER.length), 'base64')
      ).toString()
    : stored

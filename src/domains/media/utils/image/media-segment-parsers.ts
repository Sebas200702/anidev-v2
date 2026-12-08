/**
 * Segment-level parsers for semantic media paths.
 *
 * @module domains/media/utils/image/media-segment-parsers
 * @remarks Convert trailing URL segments into intermediate {@link ParsedMediaSegments} for the
 * type-first, slug-then-type, and raw-entity (music/episode) layouts.
 * @see {@link parseMediaPath}
 */

import type { MediaType } from '@media/types/media-types'
import { MediaSize as MediaSizeEnum } from '@media/types/media-types'
import {
  isSupportedMediaSize,
  isValidMediaType,
} from '@media/utils/image/media-path-guards'
import type {
  ParsedMediaSegments,
  SizeAndIndex,
} from './media-segment-parsers-types'

export type { ParsedMediaSegments } from './media-segment-parsers-types'

/** Canonical positive integer: no sign, no leading zero, no decimals. */
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d{0,8}$/

/**
 * Parses a path segment into a positive integer media index.
 *
 * @param segment - Optional index segment from the URL
 * @returns `1` when the segment is missing, the index when valid, or `null`
 * when the segment is present but not a positive integer
 * @internal
 */
const parseMediaIndex = (segment?: string): number | null => {
  if (segment === undefined) return 1
  return POSITIVE_INTEGER_PATTERN.test(segment) ? Number(segment) : null
}

/**
 * Interprets one or two trailing segments as size and/or index.
 *
 * @param sizeOrIndexSegment - Either a size keyword or the index when size is omitted
 * @param indexSegment - Index when the previous segment was a size
 * @returns Resolved {@link SizeAndIndex}, or `null` when a segment is invalid
 * (unknown size, bad index, or a trailing segment after the index)
 * @internal
 */
const parseSizeAndIndex = (
  sizeOrIndexSegment?: string,
  indexSegment?: string
): SizeAndIndex | null => {
  if (sizeOrIndexSegment && isSupportedMediaSize(sizeOrIndexSegment)) {
    const index = parseMediaIndex(indexSegment)
    return index === null ? null : { size: sizeOrIndexSegment, index }
  }

  if (indexSegment !== undefined) return null
  const index = parseMediaIndex(sizeOrIndexSegment)
  return index === null ? null : { size: MediaSizeEnum.DEFAULT, index }
}

/**
 * Parses `{entity}/{id}/{type}/...` layout.
 *
 * @internal
 */
export const parseTypeFirstPattern = (
  third?: string,
  fourth?: string,
  fifth?: string,
  entity?: string,
  extra?: string
): ParsedMediaSegments | null => {
  if (extra !== undefined || !isValidMediaType(third, entity ?? '')) {
    return null
  }

  const sizeAndIndex = parseSizeAndIndex(fourth, fifth)
  if (!sizeAndIndex) return null
  return { type: third as MediaType, ...sizeAndIndex }
}

/**
 * Parses `{entity}/{id}/{slug}/{type}/...` layout.
 *
 * @internal
 */
export const parseSlugThenTypePattern = (
  third?: string,
  fourth?: string,
  fifth?: string,
  sixth?: string,
  entity?: string
): ParsedMediaSegments | null => {
  if (!third || !isValidMediaType(fourth, entity ?? '')) {
    return null
  }

  const sizeAndIndex = parseSizeAndIndex(fifth, sixth)
  if (!sizeAndIndex) return null
  return { type: fourth as MediaType, ...sizeAndIndex, slug: third }
}

/**
 * Parses `{entity}/{id}/{type}/{version?}/{resolution?}` layout for raw entities (music/episode).
 *
 * @internal
 */
export const parseRawEntityPattern = (
  third?: string,
  fourth?: string,
  fifth?: string,
  entity = 'music',
  extra?: string
): ParsedMediaSegments | null => {
  if (extra !== undefined || !isValidMediaType(third, entity)) {
    return null
  }

  return {
    type: third as MediaType,
    size: MediaSizeEnum.DEFAULT,
    index: 1,
    version: fourth,
    resolution: fifth,
  }
}

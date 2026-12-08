/**
 * Tests for the semantic media segment parsers.
 *
 * @module domains/media/__tests__/utils/image/media-segment-parsers
 * @remarks
 * Covers the type-first, slug-then-type, and raw-entity layouts including size/index resolution
 * and index defaulting/validation. Follows the repo TDD/unit-test layout.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/config', () => ({
  mediaServiceConfig: {
    defaultQuality: 75,
    defaultFormat: 'webp',
    defaultPlaceholderUrl: 'http://localhost/placeholder.webp',
    supportedMediaTypes: [
      'poster',
      'banner',
      'background',
      'clearart',
      'clearlogo',
      'icon',
    ],
    supportedEntities: [
      'anime',
      'character',
      'staff',
      'studio',
      'episode',
      'music',
    ],
  },
}))

import { MediaSize } from '@media/types/media-types'
import {
  parseRawEntityPattern,
  parseSlugThenTypePattern,
  parseTypeFirstPattern,
} from '@media/utils/image/media-segment-parsers'

describe('parseTypeFirstPattern', () => {
  it('returns null when the media type is invalid for the entity', () => {
    expect(
      parseTypeFirstPattern('unknown', undefined, undefined, 'anime')
    ).toBeNull()
  })

  it('parses type only, defaulting size and index', () => {
    expect(
      parseTypeFirstPattern('poster', undefined, undefined, 'anime')
    ).toEqual({ type: 'poster', size: MediaSize.DEFAULT, index: 1 })
  })

  it('parses type with size and index', () => {
    expect(parseTypeFirstPattern('poster', 'large', '3', 'anime')).toEqual({
      type: 'poster',
      size: MediaSize.LARGE,
      index: 3,
    })
  })

  it('treats a non-size fourth segment as the index', () => {
    expect(parseTypeFirstPattern('poster', '2', undefined, 'anime')).toEqual({
      type: 'poster',
      size: MediaSize.DEFAULT,
      index: 2,
    })
  })

  it('returns null for non-positive or non-integer index', () => {
    expect(parseTypeFirstPattern('poster', 'small', '0', 'anime')).toBeNull()
    expect(
      parseTypeFirstPattern('poster', 'small', 'invalididx', 'anime')
    ).toBeNull()
    expect(parseTypeFirstPattern('poster', 'small', '1.5', 'anime')).toBeNull()
    expect(parseTypeFirstPattern('poster', 'small', '01', 'anime')).toBeNull()
  })

  it('returns null for an unknown size instead of falling back', () => {
    expect(
      parseTypeFirstPattern('poster', 'invalidsize', undefined, 'anime')
    ).toBeNull()
  })

  it('returns null for a segment after the index or an index-only form', () => {
    expect(parseTypeFirstPattern('poster', '2', 'extra', 'anime')).toBeNull()
    expect(
      parseTypeFirstPattern('poster', 'small', '2', 'anime', 'extra')
    ).toBeNull()
  })
})

describe('parseSlugThenTypePattern', () => {
  it('returns null for invalid size or index', () => {
    expect(
      parseSlugThenTypePattern('naruto', 'banner', 'invalidsize')
    ).toBeNull()
    expect(
      parseSlugThenTypePattern('naruto', 'banner', 'small', 'invalididx')
    ).toBeNull()
  })

  it('returns null when the slug segment is missing', () => {
    expect(
      parseSlugThenTypePattern(
        undefined,
        'poster',
        undefined,
        undefined,
        'anime'
      )
    ).toBeNull()
  })

  it('returns null when the media type is invalid', () => {
    expect(
      parseSlugThenTypePattern(
        'naruto',
        'unknown',
        undefined,
        undefined,
        'anime'
      )
    ).toBeNull()
  })

  it('parses slug, type, size, and index', () => {
    expect(
      parseSlugThenTypePattern('naruto', 'banner', 'small', '4', 'anime')
    ).toEqual({
      type: 'banner',
      size: MediaSize.SMALL,
      index: 4,
      slug: 'naruto',
    })
  })
})

describe('parseRawEntityPattern', () => {
  it('returns null when the media type is missing', () => {
    expect(parseRawEntityPattern(undefined, undefined, undefined)).toBeNull()
  })

  it('parses a music type with version and resolution', () => {
    expect(parseRawEntityPattern('audio', 'v2', '1080p')).toEqual({
      type: 'audio',
      size: MediaSize.DEFAULT,
      index: 1,
      version: 'v2',
      resolution: '1080p',
    })
  })

  it('rejects unknown music types and trailing segments', () => {
    expect(parseRawEntityPattern('foo', undefined, undefined)).toBeNull()
    expect(
      parseRawEntityPattern('audio', 'v2', '1080p', 'music', 'extra')
    ).toBeNull()
  })

  it('keeps free-text types for the episode entity', () => {
    expect(
      parseRawEntityPattern('thumbnail', undefined, undefined, 'episode')
    ).toMatchObject({ type: 'thumbnail' })
  })
})

/**
 * Unit tests for the `img-<id>` segment of the composed search URL (S27).
 *
 * @module domains/search/__tests__/utils/search-url-image
 */
import { describe, expect, it } from 'vitest'
import {
  buildSearchPath,
  canonicalSearchPath,
  imageSearchHref,
  parseSearchPath,
} from '@search/utils/search-url'

const HASH = 'a'.repeat(64)
const ID = `auto-${HASH}`

const parse = (...segments: string[]) => parseSearchPath(segments)

describe('img segment', () => {
  it('parses a result id into state.img', () => {
    const result = parse('anime', `img-${ID}`)
    expect(result).toMatchObject({
      ok: true,
      state: { type: 'anime', img: ID },
    })
  })

  it('accepts a mode with an underscore', () => {
    const id = `trace_moe-${HASH}`
    expect(parse('anime', `img-${id}`)).toMatchObject({
      ok: true,
      state: { img: id },
    })
  })

  it('combines with filters, sort and page in any order', () => {
    const result = parse('anime', 'page-2', 'genre-action', `img-${ID}`)
    expect(result).toMatchObject({
      ok: true,
      state: { img: ID, genre: ['action'], page: 2 },
    })
  })

  it('allows sort-relevance with an image (no text query needed)', () => {
    expect(parse('anime', `img-${ID}`, 'sort-relevance').ok).toBe(true)
  })

  it.each([
    ['q and img together', ['anime', 'q-berserk', `img-${ID}`]],
    ['a non-hex hash', ['anime', `img-auto-${'z'.repeat(64)}`]],
    ['a short hash', ['anime', 'img-auto-abc']],
    ['an unknown mode', ['anime', `img-bogus-${HASH}`]],
    ['an uppercase hash', ['anime', `img-auto-${'A'.repeat(64)}`]],
    ['a missing mode', ['anime', `img-${HASH}`]],
    ['a duplicate img', ['anime', `img-${ID}`, `img-${ID}`]],
    ['the manga catalog', ['manga', `img-${ID}`]],
    ['the all page', ['all', `img-${ID}`]],
  ])('rejects %s', (_label, segments) => {
    expect(parseSearchPath(segments)).toEqual({ ok: false })
  })
})

describe('building img paths', () => {
  const base = { type: 'anime' as const, genre: [], status: [], format: [] }

  it('round-trips the canonical path', () => {
    const path = `/search/anime/img-${ID}/genre-action/sort-score/page-2`
    const parsed = parseSearchPath(path.split('/').slice(2))
    expect(parsed.ok && buildSearchPath(parsed.state)).toBe(path)
    expect(canonicalSearchPath(path.split('/').slice(2))).toBe(path)
  })

  it('omits sort-relevance for an image', () => {
    expect(
      buildSearchPath({ ...base, img: ID, sort: 'relevance', page: 1 })
    ).toBe(`/search/anime/img-${ID}`)
  })

  it('imageSearchHref is the canonical anime path', () => {
    expect(imageSearchHref(ID)).toBe(`/search/anime/img-${ID}`)
  })
})

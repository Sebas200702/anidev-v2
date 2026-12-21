/**
 * Result id of the image search page (S26): `<mode>-<sha256 hex>`.
 *
 * @module domains/search/__tests__/services/image-search-result-id
 */
import { describe, expect, it } from 'vitest'
import {
  buildResultId,
  parseResultId,
} from '@search/services/image-search/result-id'

const HEX = 'a'.repeat(64)

describe('image search result id (S26)', () => {
  it('encodes mode and the sha256 of the raw input', () => {
    const id = buildResultId('auto', { bytes: new Uint8Array([1, 2, 3]) })
    expect(id).toMatch(/^auto-[0-9a-f]{64}$/)
    expect(buildResultId('auto', { bytes: new Uint8Array([1, 2, 3]) })).toBe(id)
    expect(
      buildResultId('trace_moe', { bytes: new Uint8Array([1, 2, 3]) })
    ).toMatch(/^trace_moe-[0-9a-f]{64}$/)
  })

  it('hashes the url when there are no bytes and returns null for empty input', () => {
    expect(buildResultId('auto', { url: 'https://x.test/a.png' })).toMatch(
      /^auto-[0-9a-f]{64}$/
    )
    expect(buildResultId('auto', {})).toBeNull()
    expect(buildResultId('auto', { bytes: new Uint8Array() })).toBeNull()
  })

  it('parses a valid id back to mode and hash', () => {
    expect(parseResultId(`vision_llm-${HEX}`)).toEqual({
      mode: 'vision_llm',
      hash: HEX,
    })
  })

  it.each([
    'auto',
    `auto-${'a'.repeat(63)}`,
    `auto-${'A'.repeat(64)}`,
    `auto-${'g'.repeat(64)}`,
    `bogus-${HEX}`,
    `auto-${HEX}x`,
    `../auto-${HEX}`,
    '',
  ])('rejects %j', (bad) => {
    expect(parseResultId(bad)).toBeNull()
  })
})

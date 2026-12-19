/**
 * Guards cached payload shapes against a missing `CACHE_VERSIONS` bump.
 *
 * @module lib/cache/__tests__/cache-versions
 * @remarks
 * A shape fingerprint (sorted key paths + value types, arrays by first
 * element, never values) of each payload built from committed fixtures is
 * stored next to its version in `support/cache-fingerprints.ts`. Adding,
 * removing, renaming or retyping a field changes the fingerprint and fails
 * here until the version is bumped and the row updated.
 *
 * Limits: a **content-only** change (same shape, e.g. a new href format) or a
 * change to an optional field the fixture omits is invisible to this guard and
 * still needs a manual bump. Caches listed in `UNGUARDED` have no fixture yet.
 */
import { describe, expect, it } from 'vitest'
import { CACHE_VERSIONS, type CacheVersionName } from '@lib/cache/versions'
import { CACHE_FINGERPRINTS } from './support/cache-fingerprints'
import { GUARDED_PAYLOADS, UNGUARDED } from './support/cache-payloads'
import { checkCacheEntry, shapeFingerprint } from './support/shape-fingerprint'

const names = Object.keys(CACHE_VERSIONS) as CacheVersionName[]

describe('shapeFingerprint', () => {
  it('ignores values but sees added, removed, renamed and retyped fields', () => {
    const base = { a: 1, b: { c: 'x' }, d: [{ e: true }] }
    const fp = shapeFingerprint(base)
    expect(shapeFingerprint({ a: 99, b: { c: 'y' }, d: [{ e: false }] })).toBe(
      fp
    )
    expect(shapeFingerprint({ ...base, extra: 1 })).not.toBe(fp)
    expect(shapeFingerprint({ b: base.b, d: base.d })).not.toBe(fp)
    expect(shapeFingerprint({ ...base, a: '1' })).not.toBe(fp)
    expect(shapeFingerprint({ x: 1, b: base.b, d: base.d })).not.toBe(fp)
  })
})

describe('checkCacheEntry', () => {
  const payload = { a: 1 }
  const fingerprint = shapeFingerprint(payload)

  it('passes when version and fingerprint match', () => {
    expect(
      checkCacheEntry('x', 2, payload, { x: { version: 2, fingerprint } })
    ).toBeNull()
  })

  it('names the cache when the shape changed without a bump', () => {
    const message = checkCacheEntry(
      'animeDetails',
      2,
      { a: 1, b: 2 },
      {
        animeDetails: { version: 2, fingerprint },
      }
    )
    expect(message).toContain('Cache payload "animeDetails" changed shape')
    expect(message).toContain('Bump CACHE_VERSIONS.animeDetails')
  })

  it('fails when the version was bumped but the table was not updated', () => {
    const message = checkCacheEntry('x', 3, payload, {
      x: { version: 2, fingerprint },
    })
    expect(message).toContain('version 3')
    expect(message).toContain('records 2')
  })

  it('fails when a payload has no row', () => {
    expect(checkCacheEntry('x', 1, payload, {})).toContain('no row')
  })
})

describe('CACHE_VERSIONS payload fingerprints', () => {
  it('classifies every cache as guarded or explicitly unguarded', () => {
    const guarded = Object.keys(GUARDED_PAYLOADS)
    expect([...guarded, ...UNGUARDED].sort()).toEqual([...names].sort())
    expect(Object.keys(CACHE_FINGERPRINTS).sort()).toEqual(guarded.sort())
  })

  it.each(Object.keys(GUARDED_PAYLOADS))(
    '%s matches its fingerprint',
    (name) => {
      const message = checkCacheEntry(
        name,
        CACHE_VERSIONS[name as CacheVersionName],
        GUARDED_PAYLOADS[name as CacheVersionName],
        CACHE_FINGERPRINTS
      )
      expect(message).toBeNull()
    }
  )
})

/**
 * Safety guards of the cache purge script's argument parser.
 *
 * @module lib/cache/__tests__/purge-args
 */
import { describe, expect, it } from 'vitest'
import { parsePurgeArgs } from '../../../../scripts/cache/purge-args'

describe('parsePurgeArgs', () => {
  it('is a dry run unless --yes is passed', () => {
    expect(parsePurgeArgs(['--prefix', 'anime:full:v5'])).toEqual({
      prefix: 'anime:full:v5',
      confirmed: false,
    })
    expect(
      parsePurgeArgs(['--prefix', 'anime:full:v5', '--yes']).confirmed
    ).toBe(true)
  })

  it('accepts --prefix=value', () => {
    expect(parsePurgeArgs(['--prefix=anime:full:v5']).prefix).toBe(
      'anime:full:v5'
    )
  })

  it('requires a prefix', () => {
    expect(() => parsePurgeArgs([])).toThrow('--prefix')
    expect(() => parsePurgeArgs(['--prefix'])).toThrow('--prefix')
    expect(() => parsePurgeArgs(['--prefix', '--yes'])).toThrow('--prefix')
    expect(() => parsePurgeArgs(['--prefix', '  '])).toThrow('--prefix')
  })

  it('refuses short prefixes, no namespace and glob characters', () => {
    expect(() => parsePurgeArgs(['--prefix', 'anime:'])).toThrow('too short')
    expect(() => parsePurgeArgs(['--prefix', 'animefullv5'])).toThrow('":"')
    expect(() => parsePurgeArgs(['--prefix', 'anime:full:*'])).toThrow('glob')
    expect(() => parsePurgeArgs(['--prefix', 'anime:f[u]ll'])).toThrow('glob')
  })
})

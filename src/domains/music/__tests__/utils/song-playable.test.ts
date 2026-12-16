/**
 * A song plays only when it has a theme version.
 *
 * @module domains/music/__tests__/utils/song-playable
 */
import type { MusicDetails } from '@music/types'
import { isSongPlayable } from '@music/utils/song-playable'
import { describe, expect, it } from 'vitest'

const withVersions = (count: number) =>
  ({
    versions: Array.from({ length: count }, (_, i) => ({ version: i + 1 })),
  }) as unknown as MusicDetails

describe('isSongPlayable', () => {
  it('is false without a theme version (its files resolve from one)', () => {
    expect(isSongPlayable(withVersions(0))).toBe(false)
  })

  it('is true with at least one version', () => {
    expect(isSongPlayable(withVersions(1))).toBe(true)
  })
})

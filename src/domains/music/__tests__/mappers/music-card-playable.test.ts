/**
 * The playable flag of a music card: a song plays only with a theme version.
 *
 * @module domains/music/__tests__/mappers/music-card-playable
 */
import { mapMusicCard } from '@music/mappers/music-card'
import type { MusicDB } from '@music/types/music-db-types'
import { describe, expect, it } from 'vitest'

const music = (over: Partial<MusicDB & { isPlayable: boolean }>) =>
  ({ id: 1, title: 'Blue Bird', type: 'OP', ...over }) as MusicDB

describe('mapMusicCard — playable flag', () => {
  it('carries the flag the list query computed', () => {
    expect(
      mapMusicCard({ music: music({ isPlayable: false }), artists: [] })
        .isPlayable
    ).toBe(false)
    expect(
      mapMusicCard({ music: music({ isPlayable: true }), artists: [] })
        .isPlayable
    ).toBe(true)
  })

  it('treats a row without the flag as playable', () => {
    expect(mapMusicCard({ music: music({}), artists: [] }).isPlayable).toBe(
      true
    )
  })
})

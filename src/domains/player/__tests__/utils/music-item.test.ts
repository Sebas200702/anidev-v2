/**
 * Unit tests for the music item factory used by the vanilla launchers.
 *
 * @module domains/player/__tests__/utils/music-item
 */
import { createMusicItem, parseMusicId } from '@player/utils/music-item'
import { describe, expect, it } from 'vitest'

describe('parseMusicId', () => {
  it.each([
    ['/media/music/12/audio', 12],
    ['https://anidev.test/media/music/7/audio?x=1', 7],
    ['/media/music/abc/audio', undefined],
    ['/media/anime/3/poster', undefined],
    ['', undefined],
  ])('reads %s as %s', (url, expected) => {
    expect(parseMusicId(url)).toBe(expected)
  })
})

describe('createMusicItem', () => {
  it('builds an audio-mode music item with a fresh uid', () => {
    const input = {
      audioUrl: '/media/music/12/audio',
      title: 'Yuusha',
      artist: 'YOASOBI',
      artworkUrl: '/media/music/12/cover',
    }
    const first = createMusicItem(input)
    const second = createMusicItem(input)
    expect(first).toMatchObject({
      kind: 'music',
      resourceId: 'music:12',
      title: 'Yuusha',
      subtitle: 'YOASOBI',
      artworkUrl: '/media/music/12/cover',
      payload: { musicId: 12, mode: 'audio' },
      transition: { autoAdvance: true },
    })
    expect(first?.uid).not.toBe(second?.uid)
  })

  it('returns undefined when the url is not a track audio url', () => {
    expect(createMusicItem({ audioUrl: 'x.mp3', title: 't' })).toBeUndefined()
  })
})

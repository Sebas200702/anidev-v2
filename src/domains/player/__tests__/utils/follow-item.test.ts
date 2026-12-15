/**
 * Unit tests for the follow-item route resolution.
 *
 * @module domains/player/__tests__/utils/follow-item
 */
import type { MusicItem } from '@player/types'
import { getFollowHref } from '@player/utils/follow-item'
import { createMangaItem } from '@player/utils/manga-item'
import { describe, expect, it } from 'vitest'
import { makeItem } from '../helpers/queue'

const episode = (malId: number, number: number) => ({
  uid: `ep:${malId}:${number}`,
  kind: 'episode' as const,
  resourceId: `episode:${malId}:${number}`,
  title: `Episode ${number}`,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId, episodeId: '', number },
})
const chapter = createMangaItem({
  malId: 2,
  chapterId: 'c1',
  chapterNumber: 1,
  language: 'en',
  title: 'Berserk',
})

describe('getFollowHref', () => {
  it('resolves the episode page', () => {
    expect(getFollowHref(episode(7, 3), '/anime/7/episode/2')).toBe(
      '/anime/7/episode/3'
    )
  })

  it('resolves the chapter reader', () => {
    expect(getFollowHref(chapter, '/manga/2/chapter/c0')).toBe(
      '/manga/2/chapter/c1'
    )
  })

  it('is undefined when already on that page', () => {
    expect(getFollowHref(episode(7, 3), '/anime/7/episode/3')).toBeUndefined()
  })

  it('is undefined for kinds without a page and for no item', () => {
    expect(getFollowHref(makeItem('a'), '/')).toBeUndefined()
    expect(getFollowHref(undefined, '/')).toBeUndefined()
  })

  it('requires the same anime as the page dock when one is given', () => {
    const dock = episode(7, 2)
    expect(getFollowHref(episode(7, 3), '/x', dock)).toBe('/anime/7/episode/3')
    expect(getFollowHref(episode(8, 1), '/x', dock)).toBeUndefined()
  })

  it('follows the next track when the page dock shows a track', () => {
    const track = (musicId: number): MusicItem => ({
      ...(makeItem(`m${musicId}`) as MusicItem),
      payload: { musicId, mode: 'audio' as const },
    })
    expect(getFollowHref(track(9), '/music/8/play', track(8))).toBe(
      '/music/9/play'
    )
    expect(getFollowHref(track(9), '/music/9/play', track(8))).toBeUndefined()
  })

  it('does not drag a track page or an episode page across kinds', () => {
    const track: MusicItem = {
      ...(makeItem('m9') as MusicItem),
      payload: { musicId: 9, mode: 'audio' },
    }
    expect(getFollowHref(track, '/x', episode(7, 2))).toBeUndefined()
    expect(getFollowHref(track, '/x', null)).toBeUndefined()
    expect(getFollowHref(episode(7, 3), '/x', track)).toBeUndefined()
  })

  it('stays put when the page dock already shows the item', () => {
    const track: MusicItem = {
      ...(makeItem('m9') as MusicItem),
      payload: { musicId: 9, mode: 'audio' },
    }
    expect(getFollowHref(track, '/showcase', track)).toBeUndefined()
  })
})

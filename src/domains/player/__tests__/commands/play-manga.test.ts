/**
 * Unit tests for the chapter launcher.
 *
 * @module domains/player/__tests__/commands/play-manga
 */
import { dispatch, playMangaChapter, resetTransport } from '@player/commands'
import { getCurrentUid } from '@player/services/queue'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { createMangaItem } from '@player/utils/manga-item'
import { beforeEach, describe, expect, it } from 'vitest'

const chapter = {
  malId: 2,
  chapterId: '118',
  chapterNumber: 118,
  language: 'es',
  title: 'Frieren',
}

describe('playMangaChapter', () => {
  beforeEach(() => {
    resetTransport()
    playerStore.setState(createInitialState(), true)
  })

  it('makes the chapter the current item', () => {
    playMangaChapter(chapter)
    const { queue } = playerStore.getState()
    const uid = getCurrentUid(queue)
    expect(uid && queue.items[uid]).toMatchObject({
      kind: 'manga',
      resourceId: 'manga:118',
    })
  })

  it('keeps the running chapter instead of restarting it', () => {
    playMangaChapter(chapter)
    const first = getCurrentUid(playerStore.getState().queue)
    playMangaChapter(chapter)
    expect(getCurrentUid(playerStore.getState().queue)).toBe(first)
  })

  it('replaces another item', () => {
    playMangaChapter(chapter)
    playMangaChapter({ ...chapter, chapterId: '119', chapterNumber: 119 })
    const { queue } = playerStore.getState()
    const uid = getCurrentUid(queue)
    expect(uid && queue.items[uid]?.resourceId).toBe('manga:119')
  })

  it('jumps to a chapter that is already queued instead of duplicating it', () => {
    playMangaChapter(chapter)
    const next = { ...chapter, chapterId: '119', chapterNumber: 119 }
    const queued = createMangaItem(next)
    dispatch({ type: 'enqueue', item: queued })
    playMangaChapter(next)
    const { queue } = playerStore.getState()
    expect(getCurrentUid(queue)).toBe(queued.uid)
    expect(
      queue.order.filter((uid) => queue.items[uid]?.resourceId === 'manga:119')
    ).toHaveLength(1)
  })

  it('drops the previous context when the queued chapter is played', () => {
    const episode = {
      uid: 'ep:1:1',
      kind: 'episode' as const,
      resourceId: 'episode:1:1',
      title: 'Episode 1',
      transition: { crossfadeSeconds: 0, autoAdvance: true },
      payload: { malId: 1, episodeId: '', number: 1 },
    }
    const autoEpisode = { ...episode, uid: 'ep:1:2', origin: 'auto' as const }
    dispatch({ type: 'playNow', item: episode })
    dispatch({ type: 'enqueue', item: autoEpisode })
    const queued = createMangaItem(chapter)
    dispatch({ type: 'enqueue', item: queued })
    playMangaChapter(chapter)
    const { queue } = playerStore.getState()
    expect(getCurrentUid(queue)).toBe(queued.uid)
    expect(queue.order).toEqual([queued.uid])
  })
})

/**
 * Unit tests for the chapter launcher.
 *
 * @module domains/player/__tests__/commands/play-manga
 */
import { playMangaChapter, resetTransport } from '@player/commands'
import { getCurrentUid } from '@player/services/queue'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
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
})

/**
 * Opening the next chapter requests its page exactly once.
 *
 * @module domains/player/__tests__/components/manga-next-single-navigation
 */
import { startQueueFollow } from '@player/components/MediaShell/use-queue-follow'
import { openChapter } from '@player/services/manga-session/singleton'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { createMangaItem } from '@player/utils/manga-item'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dispatch } from '@player/commands'

// The happy-dom environment cannot resolve `astro:transitions/client`; install
// its globals on the node environment instead.
await vi.hoisted(async () => {
  const { Window } = await import('happy-dom')
  const win = new Window({ url: 'http://localhost/' })
  for (const key of ['document', 'HTMLElement', 'Element'])
    vi.stubGlobal(key, win[key as keyof typeof win])
  vi.stubGlobal('window', win)
})

const navigate = vi.hoisted(() => vi.fn(async () => undefined))
vi.mock('astro:transitions/client', () => ({ navigate }))
const navigateTo = vi.hoisted(() => vi.fn(async () => undefined))
vi.mock('@player/components/MediaShell/browser', () => ({ navigateTo }))

const input = (number: number) => ({
  malId: 2,
  chapterId: `c${number}`,
  chapterNumber: number,
  language: 'en',
  title: 'Berserk',
})
const next = { chapterId: 'c2', number: 2, language: 'en' } as never
const flush = () => new Promise((resolve) => setTimeout(resolve, 20))
const total = () => navigate.mock.calls.length + navigateTo.mock.calls.length
let stop = () => {}

beforeEach(() => {
  navigate.mockClear()
  navigateTo.mockClear()
  document.body.innerHTML = ''
  playerStore.setState(createInitialState(), true)
  window.history.pushState({}, '', '/manga/2/chapter/c1')
  dispatch({ type: 'playNow', item: createMangaItem(input(1)) })
})
afterEach(() => stop())

describe('openChapter', () => {
  it('requests the chapter page once with the follow rule active', async () => {
    const dock = document.createElement('div')
    dock.dataset.playerDock = ''
    dock.dataset.item = serializeDockItem(createMangaItem(input(1)))
    document.body.append(dock)
    stop = startQueueFollow()
    openChapter(next)
    await flush()
    expect(total()).toBe(1)
  })

  it('requests it once without a dock on the page', async () => {
    stop = startQueueFollow()
    openChapter(next)
    await flush()
    expect(total()).toBe(1)
    expect(navigate).toHaveBeenCalledWith('/manga/2/chapter/c2')
  })
})

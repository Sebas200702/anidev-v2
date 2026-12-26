// @vitest-environment happy-dom
/**
 * The previous / next cards of the page follow the queue.
 *
 * @module domains/player/__tests__/components/queue-nav-script
 */
import { dispatch } from '@player/commands'
import { initQueueNav } from '@player/components/item-context/queue-nav-script'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { createMangaItem } from '@player/utils/manga-item'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const song = (musicId: number) => ({
  uid: `s${musicId}`,
  kind: 'music' as const,
  resourceId: `music:${musicId}`,
  title: `Song ${musicId}`,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId, mode: 'audio' as const },
})
const slot = (side: string) => `
  <div data-nav-side="${side}">
    <a href="/music/99/catalog"><span data-nav-thumb></span>
      <span data-nav-label>OP</span><span data-nav-title>Catalog</span></a>
    <span data-nav-empty hidden>None</span>
  </div>`
const find = <T extends HTMLElement>(side: string, what: string) =>
  document.querySelector<T>(`[data-nav-side="${side}"] ${what}`) as T
const title = (side: string) => find(side, '[data-nav-title]').textContent
const currentUid = () => {
  const { queue } = playerStore.getState()
  return queue.playOrder[queue.cursor]
}

let stop: (() => void) | undefined

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
  document.body.innerHTML = `<div data-player-dock></div>
    <nav data-queue-nav>${slot('previous')}${slot('next')}</nav>`
  const dock = document.querySelector<HTMLElement>('[data-player-dock]')
  if (dock) dock.dataset.item = serializeDockItem(song(1))
  stop = initQueueNav()
})
afterEach(() => stop?.())

describe('initQueueNav', () => {
  it('leaves the cards of the page until its item plays', () => {
    expect(title('next')).toBe('Catalog')
    dispatch({ type: 'playNow', item: song(5) })
    expect(title('next')).toBe('Catalog')
  })

  it('follows every change of the queue', () => {
    dispatch({ type: 'playNow', item: song(1) })
    dispatch({ type: 'enqueueMany', items: [song(2), song(3)] })
    expect(title('next')).toBe('Song 2')
    expect(find(`next`, 'a').getAttribute('href')).toBe('/music/2/song-2')
    expect(find('previous', 'a').hidden).toBe(true)
    expect(find('previous', '[data-nav-empty]').hidden).toBe(false)
    dispatch({ type: 'remove', uid: 's2' })
    expect(title('next')).toBe('Song 3')
  })

  it('moves the queue when pressed', () => {
    dispatch({ type: 'playNow', item: song(1) })
    dispatch({ type: 'enqueueMany', items: [song(2), song(3)] })
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    find('next', '[data-nav-title]').dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(currentUid()).toBe('s2')
    // The page is about to change: no jump to other songs meanwhile.
    expect(title('next')).toBe('Song 2')
  })

  it('opens the link of the page when the queue says nothing', () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    find('next', '[data-nav-title]').dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })
})

describe('manga chapter cards', () => {
  const chapter = (chapterNumber: number) =>
    createMangaItem({
      malId: 2,
      chapterId: String(chapterNumber),
      chapterNumber,
      language: 'en',
      title: 'Berserk',
    })

  beforeEach(() => {
    stop?.()
    const next = slot('next').replace('/music/99/catalog', '/manga/2/chapter/2')
    document.body.innerHTML = `<div data-player-dock></div>
      <nav data-queue-nav>${slot('previous')}${next}</nav>`
    const dock = document.querySelector<HTMLElement>('[data-player-dock]')
    if (dock) dock.dataset.item = serializeDockItem(chapter(1))
    stop = initQueueNav()
    dispatch({ type: 'playNow', item: chapter(1) })
  })

  it('keeps the card of the page for the same chapter', () => {
    dispatch({ type: 'enqueueMany', items: [chapter(2)] })
    expect(title('next')).toBe('Catalog')
    expect(
      find('next', '[data-nav-title]').closest('[data-from-queue]')
    ).not.toBeNull()
  })

  it('numbers another chapter and names its manga', () => {
    dispatch({ type: 'enqueueMany', items: [chapter(3)] })
    expect(find('next', '[data-nav-label]').textContent).toBe('Ch. 3 · Next')
    expect(title('next')).toBe('Berserk')
  })
})

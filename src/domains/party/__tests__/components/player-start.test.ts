// @vitest-environment happy-dom
import {
  readPlayerStart,
  showPlayerStart,
} from '@party/components/create-room/player-start'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const item = (uid: string, extra: Partial<MediaItem> = {}) =>
  ({
    uid,
    kind: 'music',
    title: `Title ${uid}`,
    subtitle: 'milet',
    payload: {},
    ...extra,
  }) as MediaItem

const load = (items: MediaItem[], cursor: number, playOrder?: string[]) =>
  playerStore.setState({
    queue: {
      ...playerStore.getState().queue,
      items: Object.fromEntries(items.map((i) => [i.uid, i])),
      playOrder: playOrder ?? items.map((i) => i.uid),
      cursor,
    },
    playback: {
      uid: items[0]?.uid ?? null,
      status: 'paused',
      positionAt: { position: 42, wallClock: 0 },
      rate: 1,
    },
  })

const initial = playerStore.getState()
afterEach(() => playerStore.setState(initial, true))

describe('readPlayerStart', () => {
  it('is null with an empty player or no current item', () => {
    load([], -1)
    expect(readPlayerStart()).toBeNull()
    load([item('a')], -1)
    expect(readPlayerStart()).toBeNull()
  })

  it('takes the current item and everything after it with the position', () => {
    load([item('a'), item('b'), item('c')], 1)
    const start = readPlayerStart()
    expect(start?.items.map((i) => i.uid)).toEqual(['b', 'c'])
    expect(start?.position).toBe(42)
  })

  it('skips play-order entries without an item', () => {
    load([item('a'), item('b')], 0, ['a', 'ghost', 'b'])
    expect(readPlayerStart()?.items.map((i) => i.uid)).toEqual(['a', 'b'])
  })
})

describe('showPlayerStart', () => {
  let form: HTMLFormElement
  beforeEach(() => {
    form = document.createElement('form')
    form.innerHTML = `<div data-start-with hidden>
      <span data-start-title></span><span data-start-kind></span>
      <span data-start-count></span><div data-start-image></div></div>`
  })
  const text = (name: string) =>
    form.querySelector(`[data-start-${name}]`) as HTMLElement

  it('does nothing without the row', () => {
    load([item('a')], 0)
    expect(() => showPlayerStart(document.createElement('form'))).not.toThrow()
  })

  it('hides the row when the player is empty', () => {
    const row = form.querySelector<HTMLElement>('[data-start-with]')
    if (row) row.hidden = false
    load([], -1)
    showPlayerStart(form)
    expect(row?.hidden).toBe(true)
    expect(text('title').textContent).toBe('')
  })

  it('says what comes along, with the artwork when there is one', () => {
    load([item('a', { artworkUrl: '/art.png' }), item('b'), item('c')], 0)
    showPlayerStart(form)
    expect(form.querySelector<HTMLElement>('[data-start-with]')?.hidden).toBe(
      false
    )
    expect(text('title').textContent).toBe('Title a')
    expect(text('kind').textContent).toBe('SONG · milet · From your player')
    expect(text('count').textContent).toBe('Your queue of 2 comes along')
    expect(text('image').hidden).toBe(false)
    expect(text('image').querySelector('img')?.getAttribute('src')).toBe(
      '/art.png'
    )
  })

  it('says everyone lands on it when nothing else waits, and hides a missing image', () => {
    load([item('a')], 0)
    showPlayerStart(form)
    expect(text('count').textContent).toBe('Everyone lands where you are')
    expect(text('image').hidden).toBe(true)
    expect(text('image').querySelector('img')).toBeNull()
  })

  it('tolerates a row without some of its parts', () => {
    form.innerHTML = '<div data-start-with></div>'
    load([item('a')], 0)
    expect(() => showPlayerStart(form)).not.toThrow()
  })
})

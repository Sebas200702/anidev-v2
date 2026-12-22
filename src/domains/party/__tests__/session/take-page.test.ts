/**
 * @module domains/party/__tests__/session/take-page.test
 */
import { putOn } from '@party/session/enqueue'
import { isLeftBehind } from '@party/session/follow-page'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { takePage } from '@party/session/take-page'
import type { MediaItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createMember, createRoom } from './support'

vi.mock('@party/session/enqueue', () => ({ putOn: vi.fn() }))

let count = 0
const page = (): MediaItem => ({
  uid: 'page',
  kind: 'episode',
  resourceId: `episode:1:${++count + 100}`,
  title: 'Page',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  origin: 'user',
  payload: { malId: 1, episodeId: '', number: count + 100, posterUrl: '' },
})
const here = () => true
const enter = (role: 'dj' | 'listener', isReady = true) =>
  partySessionStore.setState(
    createRoom({
      isReady,
      members: [createMember('me', { role })],
      items: { a: createItem('a') },
    })
  )

beforeEach(() => vi.mocked(putOn).mockReset())
afterEach(() => partySessionStore.setState(NO_SESSION))

describe('takePage', () => {
  it('changes the room once for who may do it alone', () => {
    enter('dj')
    const item = page()
    takePage(item, here)
    takePage(item, here)
    expect(putOn).toHaveBeenCalledExactlyOnceWith(item)
  })

  it('bothers nobody when it would have to be asked for', () => {
    enter('listener')
    takePage(page(), here)
    expect(putOn).not.toHaveBeenCalled()
  })

  it('leaves it alone when the room is already on it', () => {
    enter('dj')
    const { items, playback } = partySessionStore.getState()
    const { resourceId } = items[playback?.uid ?? '']
    takePage({ ...page(), resourceId }, here)
    expect(putOn).not.toHaveBeenCalled()
  })

  it('waits for the state of the room, if the page is still there', () => {
    enter('dj', false)
    takePage(page(), here)
    takePage(page(), () => false)
    expect(putOn).not.toHaveBeenCalled()
    partySessionStore.setState({ isReady: true })
    expect(putOn).toHaveBeenCalledOnce()
  })
})

describe('isLeftBehind', () => {
  const at = (uid: string) =>
    createRoom({
      items: { a: createItem('a'), b: createItem('b') },
      playback: { ...createRoom({}).playback, uid } as never,
    })
  it('is the page of what the room was on, and only that one', () => {
    const { resourceId } = createItem('a')
    expect(isLeftBehind(at('a'), at('b'), resourceId)).toBe(true)
    expect(isLeftBehind(at('a'), at('a'), resourceId)).toBe(false)
    expect(isLeftBehind(at('a'), at('b'), 'episode:1:9')).toBe(false)
    expect(isLeftBehind(at('a'), at('b'), undefined)).toBe(false)
  })
})

/**
 * @module domains/party/__tests__/session/intercept.test
 */
import { interceptPlayback } from '@party/session/intercept'
import type { OpenedPage } from '@party/session/open-page'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ORIGIN = 'https://site.example'
const EPISODE = '/anime/1/episode/3'
const ROOM = '/party/ABCDEFGH'
let remembered: string | null
let target: EventTarget
const open = vi.fn<(code: string, path: string) => Promise<OpenedPage>>()
const replaceState = vi.fn()

const navigate = async (to: string, from = '/', navigationType = 'push') => {
  const load = vi.fn(async () => {})
  const event = Object.assign(new Event('astro:before-preparation'), {
    to: new URL(to, ORIGIN),
    from: new URL(from, ORIGIN),
    navigationType,
    loader: load,
    newDocument: 'old' as unknown,
  })
  target.dispatchEvent(event)
  await event.loader()
  const swap = vi.fn()
  const beforeSwap = Object.assign(new Event('astro:before-swap'), { swap })
  target.dispatchEvent(beforeSwap)
  beforeSwap.swap()
  return {
    to: event.to.pathname,
    loads: load.mock.calls.length,
    isSwapped: swap.mock.calls.length === 1,
  }
}

beforeEach(() => {
  remembered = 'ABCDEFGH'
  target = new EventTarget()
  open.mockReset().mockResolvedValue('room')
  replaceState.mockReset()
  vi.stubGlobal('sessionStorage', { getItem: () => remembered })
  vi.stubGlobal('history', { state: { index: 2 }, replaceState })
  vi.stubGlobal('document', {
    title: '',
    implementation: { createHTMLDocument: () => 'empty' },
  })
  interceptPlayback(open, target as unknown as Document)
})
afterEach(() => vi.unstubAllGlobals())

describe('interceptPlayback', () => {
  it('goes to the room and says what was pressed', async () => {
    expect(await navigate(EPISODE)).toEqual({
      to: ROOM,
      loads: 1,
      isSwapped: true,
    })
    expect(open).toHaveBeenCalledExactlyOnceWith('ABCDEFGH', EPISODE)
  })

  it('leaves everything else alone', async () => {
    expect((await navigate('/anime/1/frieren')).to).toBe('/anime/1/frieren')
    remembered = null
    expect((await navigate(EPISODE)).to).toBe(EPISODE)
    expect(open).not.toHaveBeenCalled()
  })

  it('does not load the room again from inside it', async () => {
    expect(await navigate(EPISODE, ROOM)).toEqual({
      to: ROOM,
      loads: 0,
      isSwapped: false,
    })
    expect(open).toHaveBeenCalledOnce()
  })

  it('shows the page after all when there is no room for it', async () => {
    open.mockResolvedValue('page')
    expect((await navigate(EPISODE)).to).toBe(EPISODE)
  })

  it('stays put when they thought better of it', async () => {
    open.mockResolvedValue('stay')
    expect(await navigate(EPISODE, '/search')).toMatchObject({
      to: '/search',
      isSwapped: false,
    })
  })

  it('never changes the room by going back', async () => {
    expect((await navigate(EPISODE, '/', 'traverse')).to).toBe(ROOM)
    expect(replaceState).toHaveBeenCalledWith({ index: 2 }, '', ORIGIN + ROOM)
    expect(open).not.toHaveBeenCalled()
  })
})

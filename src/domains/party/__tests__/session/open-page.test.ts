/**
 * @module domains/party/__tests__/session/open-page.test
 */
import { openPage } from '@party/session/open-page'
import { settleQueue } from '@party/session/settle-queue'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { playerStore } from '@player/stores/use-player-store/store'
import type { QueuePrefs } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createMember, createRoom } from './support'

const CODE = 'ABCDEFGH'
const fetchMock = vi.fn()
let number = 0
/** A different page every time: the same one twice in a row counts once. */
const nextPage = () => `/anime/1/episode/${++number}`
const answer = (status: number, body: unknown) =>
  fetchMock.mockImplementationOnce(
    async () => new Response(JSON.stringify(body), { status })
  )
const prefer = (onPlay: QueuePrefs['onPlay']) =>
  playerStore.setState(({ prefs }) => ({
    prefs: { ...prefs, queue: { ...prefs.queue, onPlay } },
  }))
const enter = (role: 'host' | 'listener' = 'host') =>
  partySessionStore.setState(
    createRoom({ members: [createMember('me', { role })] })
  )

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
  enter()
})
afterEach(() => {
  vi.unstubAllGlobals()
  partySessionStore.setState(NO_SESSION)
  prefer('keep')
})

describe('openPage', () => {
  it('tells the server once, however many times it was pressed', async () => {
    const path = nextPage()
    answer(200, { data: { outcome: 'playing' } })
    expect(await openPage(CODE, path)).toBe('room')
    expect(await openPage(CODE, path)).toBe('room')
    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(`/api/party-rooms/${CODE}/open`)
    expect(JSON.parse(init.body)).toEqual({ path })
  })

  it('explains what may not be done', async () => {
    answer(200, { data: { outcome: 'blocked', permission: 'pick' } })
    expect(await openPage(CODE, nextPage())).toBe('room')
    expect(partySessionStore.getState().denied).toBe('pick')
  })

  it('sits down again when the seat was given up', async () => {
    answer(403, { code: 'AUTH_FORBIDDEN' })
    answer(200, { data: {} })
    answer(200, { data: { outcome: 'playing' } })
    expect(await openPage(CODE, nextPage())).toBe('room')
    expect(fetchMock.mock.calls.map(([url]) => url.split('/').at(-1))).toEqual([
      'open',
      'join',
      'open',
    ])
  })

  it('gives the page back when the room is over or plays nothing', async () => {
    answer(409, { code: 'PARTY_ROOM_CLOSED' })
    expect(await openPage(CODE, nextPage())).toBe('page')
    answer(404, { code: 'PARTY_NOTHING_TO_PLAY' })
    expect(await openPage(CODE, nextPage())).toBe('page')
  })
})

describe('settleQueue', () => {
  it('empties the queue only on the word of the host', async () => {
    prefer('replace')
    expect(await settleQueue('episode:9:9')).toBe(true)
    enter('listener')
    expect(await settleQueue('episode:9:9')).toBe(false)
  })

  it('asks the host who wants to be asked', async () => {
    prefer('ask')
    expect(await settleQueue('x', async () => 'replace')).toBe(true)
    expect(await settleQueue('x', async () => 'keep')).toBe(false)
    expect(await settleQueue('x', async () => null)).toBeNull()
  })

  it('has nothing to settle when only lined up things wait', async () => {
    prefer('replace')
    partySessionStore.setState({
      items: { a: createItem('a'), b: createItem('b', { origin: 'auto' }) },
    })
    expect(await settleQueue('x')).toBe(false)
  })
})

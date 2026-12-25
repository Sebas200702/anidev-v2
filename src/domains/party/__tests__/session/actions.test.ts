/**
 * @module domains/party/__tests__/session/actions.test
 */
import { toast } from '@components/toaster'
import { partyCommandSchema } from '@party/schemas'
import { roomControls, roomTransport, takeOut } from '@party/session/actions'
import { markSent } from '@party/session/recent'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { toPartyItem } from '@party/utils/to-party-item'
import { createCommand, type CommandInput } from '@player/commands/envelope'
import type { PartyPermissionLevels } from '@party/types'
import type { MediaItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem, createMember, createRoom } from './support'

vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

const episode: MediaItem = {
  uid: 'ep',
  kind: 'episode',
  resourceId: 'episode:1:2',
  title: 'Two',
  artworkUrl: 'https://cdn.example/a.jpg?token=1',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  origin: 'user',
  payload: {
    malId: 1,
    episodeId: '2',
    number: 2,
    posterUrl: 'https://cdn.example/p.jpg',
  },
}

const fetchMock = vi.fn()
const answer = (status: number, body: unknown = { data: {} }) =>
  new Response(JSON.stringify(body), { status })
const bodies = () =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body))
const send = (input: CommandInput) =>
  roomTransport.send(createCommand(input, 0))
const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

const joinAs = (role: 'dj' | 'listener') =>
  partySessionStore.setState(
    createRoom({
      members: [createMember('me', { role }), createMember('noa')],
      items: {
        a: createItem('a', { addedBy: 'noa' }),
        b: createItem('b', { addedBy: 'me' }),
      },
    })
  )

describe('room actions', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('window', { location: { pathname: '/party/ABCDEFGH' } })
    fetchMock.mockReset().mockImplementation(async () => answer(200))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    partySessionStore.setState(NO_SESSION)
  })

  it('sends commands the server accepts', async () => {
    joinAs('dj')
    send({ type: 'enqueue', item: episode })
    send({ type: 'playNext', item: { ...episode, uid: 'ep2' } })
    send({ type: 'jumpTo', uid: 'b' })
    send({ type: 'move', uid: 'b', toIndex: 0 })
    send({ type: 'next', reason: 'user' })
    roomControls.seek(-4)
    roomControls.setRate(1.5)
    roomControls.toggle()
    await settle()
    expect(bodies().map(({ type }) => type)).toEqual([
      'enqueue',
      'enqueue',
      'setCurrent',
      'move',
      'next',
      'seek',
      'rate',
      'pause',
    ])
    for (const body of bodies())
      expect(partyCommandSchema.safeParse(body).error).toBeUndefined()
    expect(bodies()[1].payload.position).toBe('next')
  })

  it('explains a blocked action instead of sending it', async () => {
    joinAs('listener')
    roomControls.seek(4)
    await settle()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(partySessionStore.getState().denied).toBe('seek')
  })

  it('asks for what needs a yes', async () => {
    joinAs('listener')
    roomControls.pause()
    await settle()
    expect(fetchMock.mock.calls[0][0]).toBe('/api/party-rooms/ABCDEFGH/asks')
    expect(partyCommandSchema.safeParse(bodies()[0]).error).toBeUndefined()
    expect(partySessionStore.getState().denied).toBeNull()
  })

  it('a listener may take back only what they added', async () => {
    joinAs('listener')
    takeOut('b')
    takeOut('a')
    await settle()
    expect(bodies().map(({ payload }) => payload.uid)).toEqual(['b'])
    expect(partySessionStore.getState().denied).toBe('remove')
  })

  it('never asks for what comes along by itself', async () => {
    joinAs('listener')
    send({ type: 'enqueue', item: { ...episode, origin: 'auto' } })
    send({ type: 'clear' })
    send({ type: 'setShuffle', enabled: true })
    await settle()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('resends on top of the current revision', async () => {
    joinAs('dj')
    fetchMock.mockImplementationOnce(async () => {
      partySessionStore.setState({ revision: 8 })
      return answer(409, {
        code: 'PARTY_STALE_REVISION',
        meta: { details: { currentRevision: 8 } },
      })
    })
    roomControls.pause()
    await settle()
    expect(bodies().map(({ baseRevision }) => baseRevision)).toEqual([5, 8])
    expect(bodies()[0].id).toBe(bodies()[1].id)
  })

  it('does not skip twice when somebody else just skipped', async () => {
    joinAs('dj')
    fetchMock.mockImplementationOnce(async () => {
      const { playback } = partySessionStore.getState()
      partySessionStore.setState({
        revision: 6,
        playback: playback && { ...playback, uid: 'b' },
      })
      return answer(409, {
        code: 'PARTY_STALE_REVISION',
        meta: { details: { currentRevision: 6 } },
      })
    })
    send({ type: 'next', reason: 'user' })
    await settle()
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})

describe('playing something else in a room', () => {
  beforeEach(() => {
    markSent('')
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('window', { location: { pathname: '/party/ABCDEFGH' } })
    fetchMock.mockReset().mockImplementation(async () => answer(200))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    partySessionStore.setState(NO_SESSION)
  })
  const levels = (listener: Partial<PartyPermissionLevels>) => {
    joinAs('listener')
    const { rolePermissions } = partySessionStore.getState()
    partySessionStore.setState({
      rolePermissions: {
        ...rolePermissions,
        listener: { ...rolePermissions.listener, ...listener },
      },
    })
  }

  it('replaces what is on', async () => {
    joinAs('dj')
    send({ type: 'playNow', item: episode })
    await settle()
    expect(bodies()[0]).toMatchObject({
      type: 'enqueue',
      payload: { position: 'now' },
    })
    expect(partyCommandSchema.safeParse(bodies()[0]).error).toBeUndefined()
  })

  it('jumps to it when the queue already has it', async () => {
    joinAs('dj')
    const { items } = partySessionStore.getState()
    send({
      type: 'playNow',
      item: { ...episode, resourceId: items.b.resourceId },
    })
    await settle()
    expect(bodies()).toMatchObject([
      { type: 'setCurrent', payload: { uid: 'b' } },
    ])
  })

  it('only needs to add when nothing is on', async () => {
    levels({ add: 'allow', pick: 'block' })
    partySessionStore.setState({ playback: null })
    send({ type: 'playNow', item: episode })
    await settle()
    expect(bodies()[0].payload.position).toBeUndefined()
  })

  it('lines it up, and says so, when they may add but not pick', async () => {
    levels({ add: 'allow', pick: 'block' })
    send({ type: 'playNow', item: episode })
    await settle()
    expect(fetchMock.mock.calls[0][0]).toMatch(/commands$/)
    expect(bodies()[0].payload.position).toBeUndefined()
    expect(partySessionStore.getState().denied).toBeNull()
    expect(toast).toHaveBeenLastCalledWith(
      expect.objectContaining({
        title: 'Added to the queue. Someone else picks what plays.',
      })
    )
  })

  it('asks when picking needs a yes', async () => {
    levels({ add: 'allow', pick: 'ask' })
    send({ type: 'playNow', item: episode })
    await settle()
    expect(fetchMock.mock.calls[0][0]).toMatch(/asks$/)
    expect(bodies()[0].payload.position).toBe('now')
  })
})

describe('playing a list in a room', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('window', { location: { pathname: '/party/ABCDEFGH' } })
    fetchMock.mockReset().mockImplementation(async () => answer(200))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    partySessionStore.setState(NO_SESSION)
  })

  it('puts the first one on, then adds the rest', async () => {
    joinAs('dj')
    const rest = { ...episode, uid: 'ep9', resourceId: 'episode:1:9' }
    send({
      type: 'playNow',
      item: { ...episode, uid: 'ep8', resourceId: 'episode:1:8' },
    })
    send({ type: 'enqueueMany', items: [{ ...rest, origin: 'auto' }] })
    await settle()
    expect(
      bodies().map(({ payload }) => [payload.items[0].uid, payload.position])
    ).toEqual([
      ['ep8', 'now'],
      ['ep9', undefined],
    ])
  })
})

describe('toPartyItem', () => {
  it('drops every address that is not a plain path', () => {
    const item = toPartyItem(episode)
    expect(item.artworkUrl).toBeUndefined()
    expect(item.payload).toEqual({ malId: 1, episodeId: '2', number: 2 })
  })
})

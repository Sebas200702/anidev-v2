/**
 * @module domains/party/__tests__/session/actions-transport.test
 */
// @vitest-environment happy-dom
import { roomTransport } from '@party/session/actions'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { createCommand, type CommandInput } from '@player/commands/envelope'
import type { MediaItem } from '@player/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoom } from './support'

const m = vi.hoisted(() => ({
  enqueue: vi.fn(),
  putOn: vi.fn(),
  resumeHere: vi.fn(),
  act: vi.fn(),
  request: vi.fn(),
  navigateTo: vi.fn(),
}))

vi.mock('@party/session/enqueue', () => ({
  enqueue: m.enqueue,
  putOn: m.putOn,
}))
vi.mock('@party/session/player-bridge', () => ({
  resumeHere: m.resumeHere,
}))
vi.mock('@party/session/request', () => ({
  act: m.act,
  request: m.request,
}))
vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: m.navigateTo,
}))

const item = (uid: string) => ({ uid }) as unknown as MediaItem
const send = (input: CommandInput) =>
  roomTransport.send(createCommand(input, 0))
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const playing = (extra: object = {}) =>
  partySessionStore.setState(createRoom(extra))

beforeEach(() => {
  vi.clearAllMocks()
  partySessionStore.setState({ ...NO_SESSION })
  window.history.pushState({}, '', '/anime/1')
})

describe('roomTransport', () => {
  it('maps queue commands to the room ones', () => {
    send({ type: 'next', reason: 'user' })
    send({ type: 'previous', positionSeconds: 0 })
    send({ type: 'enqueue', item: item('a') })
    send({ type: 'playNext', item: item('b') })
    send({ type: 'jumpTo', uid: 'c' })
    send({ type: 'move', uid: 'd', toIndex: 2 })
    expect(m.act.mock.calls).toEqual([
      ['skip', { type: 'next' }],
      ['skip', { type: 'previous' }],
      ['pick', { type: 'setCurrent', payload: { uid: 'c' } }],
      ['order', { type: 'move', payload: { uid: 'd', toIndex: 2 } }],
    ])
    expect(m.enqueue.mock.calls).toEqual([[[item('a')]], [[item('b')], true]])
  })

  it('leaves own-queue commands alone', () => {
    send({ type: 'clear' })
    send({ type: 'setShuffle', enabled: true })
    expect(m.act).not.toHaveBeenCalled()
    expect(m.enqueue).not.toHaveBeenCalled()
  })

  it('removing asks only for what is needed: skip for what is on', () => {
    playing({ userId: 'me' })
    send({ type: 'remove', uid: 'a' })
    expect(m.request).toHaveBeenCalledWith(['remove', 'skip'], {
      type: 'remove',
      payload: { uid: 'a' },
    })
    send({ type: 'remove', uid: 'b' })
    expect(m.request).toHaveBeenLastCalledWith(['remove'], {
      type: 'remove',
      payload: { uid: 'b' },
    })
  })

  it('sends the viewer to the room after putting something on', async () => {
    playing()
    m.putOn.mockResolvedValue(true)
    send({ type: 'playNow', item: item('a') })
    await settle()
    expect(m.putOn).toHaveBeenCalledWith(item('a'))
    expect(m.navigateTo).toHaveBeenCalledWith('/party/ABCDEFGH')
  })

  it('stays put when already in the room or when it did not go on', async () => {
    playing()
    m.putOn.mockResolvedValue(true)
    window.history.pushState({}, '', '/party/ABCDEFGH')
    send({ type: 'playNow', item: item('a') })
    await settle()
    m.putOn.mockResolvedValue(false)
    window.history.pushState({}, '', '/anime/1')
    send({ type: 'playNow', item: item('b') })
    await settle()
    expect(m.navigateTo).not.toHaveBeenCalled()
  })

  it('adds the rest of a playlist once the first is on', async () => {
    let finish: (value: boolean) => void = () => {}
    m.putOn.mockReturnValue(new Promise((r) => (finish = r)))
    send({ type: 'playNow', item: item('a') })
    send({ type: 'enqueueMany', items: [item('b'), item('c')] })
    expect(m.enqueue).not.toHaveBeenCalled()
    finish(true)
    await settle()
    expect(m.enqueue).toHaveBeenCalledWith([item('b'), item('c')])
  })

  it('drops the rest of a playlist when the first did not go on', async () => {
    m.putOn.mockResolvedValue(false)
    send({ type: 'playNow', item: item('a') })
    send({ type: 'enqueueMany', items: [item('b')] })
    await settle()
    expect(m.enqueue).not.toHaveBeenCalled()
  })

  it('adds a playlist at once when nothing is being put on', () => {
    send({ type: 'enqueueMany', items: [item('b')] })
    expect(m.enqueue).toHaveBeenCalledWith([item('b')])
  })

  it('has no remote commands to listen to', () => {
    expect(roomTransport.onRemote(() => {})()).toBeUndefined()
  })
})

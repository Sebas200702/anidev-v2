/**
 * What others do, and what the room answers, in the toaster (T19, T20, T32).
 *
 * @module domains/party/__tests__/session/room-toasts.test
 */
import { toastStore } from '@components/toaster/instance'
import { feedAsk } from '@party/session/asks'
import { feedEvent } from '@party/session/feed'
import { startParty } from '@party/session/start'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import {
  lastToast,
  pressAction,
  toasts,
} from '@player/__tests__/helpers/feedback'
import { makeItem } from '@player/__tests__/helpers/queue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { refuse, reply, settle } from './feedback-support'
import { createMember, createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn() }))
vi.mock('@config/env')
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))
vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))
vi.mock('@party/session/player-bridge', () => ({ applyToPlayer: vi.fn() }))
vi.mock('@party/session/runtime', () => ({
  joinParty: vi.fn(async () => ({ isOk: true })),
}))

const open = (role: 'host' | 'listener' = 'listener') => {
  partySessionStore.setState(NO_SESSION)
  partySessionStore.setState(
    createRoom({
      members: [createMember('me', { role }), createMember('noa')],
    })
  )
}
const command = (actorId: string, revision: number) =>
  feedEvent({
    type: 'command',
    revision,
    data: { id: 'c', actorId, type: 'pause' },
  })

beforeEach(() => {
  vi.clearAllMocks()
  m.callParty.mockResolvedValue(reply())
  for (const { id } of toastStore.items()) toastStore.dismiss(id)
  open()
})

describe('what others do', () => {
  it('updates one toast, and ignores my own', () => {
    command('noa', 6)
    command('noa', 7)
    command('me', 8)
    expect(toasts().map(({ id, title }) => [id, title])).toEqual([
      ['party-activity', 'NOA paused'],
      ['party-activity', 'NOA paused'],
    ])
  })

  it.each([
    { action: 'role', userId: 'noa', role: 'dj' },
    { action: 'left', userId: 'noa', isRemoved: true },
    { action: 'host', userId: 'noa', previousHostId: 'me' },
  ] as const)('stays quiet about what I did as host: %j', (data) => {
    open('host')
    feedEvent({ type: 'members', data })
    expect(toasts()).toEqual([])
  })

  it('never pushes out a toast with Undo or an error', () => {
    toastStore.show({ kind: 'error', title: 'one' })
    toastStore.show({ kind: 'info', title: 'two' })
    toastStore.show({ kind: 'info', title: 'three' })
    command('noa', 6)
    expect(toasts()).toEqual([])
  })
})

describe('asks', () => {
  it('says the answer', () => {
    partySessionStore.setState({
      asked: [{ id: 'q', type: 'next', what: 'skip', permissions: ['skip'] }],
    })
    feedAsk({
      action: 'answered',
      id: 'q',
      answeredBy: 'noa',
      outcome: 'accepted',
    })
    expect(lastToast()).toMatchObject({ kind: 'info', title: 'NOA said yes' })
  })
})

describe('opening a room with my queue', () => {
  it('says the queue did not come along, and Retry sends it again', async () => {
    m.callParty.mockResolvedValue(refuse())
    await startParty('ABCDEFGH', { items: [makeItem('x')], position: 1 })
    expect(lastToast()).toMatchObject({
      kind: 'error',
      title: 'Your queue did not come along',
      action: { label: 'Retry' },
    })
    m.callParty.mockClear()
    m.callParty.mockResolvedValue(reply())
    await pressAction()
    await settle()
    expect(m.callParty.mock.calls[0]?.[2]).toMatchObject({ type: 'enqueue' })
  })
})

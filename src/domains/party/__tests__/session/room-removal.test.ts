/**
 * Taking things out of the room's queue (T31, C19, C20).
 *
 * @module domains/party/__tests__/session/room-removal.test
 */
import { confirmAction } from '@components/confirm'
import { clearRoomQueue, removeRoomItem } from '@party/session/room-removal'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import {
  lastToast,
  pressAction,
  toasts,
} from '@player/__tests__/helpers/feedback'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { refuse, reply, settle } from './feedback-support'
import { createItem, createMember, createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn() }))
vi.mock('@config/env')
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))
vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

const sent = () =>
  m.callParty.mock.calls.map(([, , { type, payload }]) => ({ type, payload }))
const uidsSent = () =>
  sent().map(({ type, payload }) =>
    type === 'enqueue'
      ? [type, payload.items.map((item: { uid: string }) => item.uid)]
      : [type, payload?.uid, payload?.toIndex]
  )

const open = (role: 'host' | 'listener' = 'host') => {
  partySessionStore.setState(NO_SESSION)
  partySessionStore.setState(
    createRoom({
      members: [createMember('me', { role }), createMember('noa')],
      items: {
        a: createItem('a', { addedBy: 'me' }),
        b: createItem('b', { addedBy: 'me' }),
        c: createItem('c', { addedBy: 'noa' }),
        d: createItem('d', { addedBy: 'me' }),
      },
      order: ['a', 'b', 'c', 'd'],
      playback: {
        uid: 'b',
        status: 'playing',
        positionAt: { position: 1, wallClock: 1 },
        rate: 1,
      },
    })
  )
}
/** What the room's stream would do once a removal lands. */
const gone = (...uids: string[]) =>
  partySessionStore.setState(({ order }) => ({
    order: order.filter((uid) => !uids.includes(uid)),
  }))

beforeEach(() => {
  vi.clearAllMocks()
  m.callParty.mockResolvedValue(reply())
  vi.mocked(confirmAction).mockResolvedValue('confirm')
  open()
})

describe('one row', () => {
  it('goes at once when it is mine, and Undo puts it back', async () => {
    await removeRoomItem('d')
    expect(confirmAction).not.toHaveBeenCalled()
    expect(lastToast()).toMatchObject({
      kind: 'removed',
      title: 'Removed from the queue',
      detail: 'Title d',
      action: { label: 'Undo' },
    })
    gone('d')
    await pressAction()
    await settle()
    expect(uidsSent()).toEqual([
      ['remove', 'd', undefined],
      ['enqueue', ['d']],
    ])
  })

  it('moves it back to its place', async () => {
    open('host')
    await removeRoomItem('c')
    gone('c')
    await pressAction()
    await settle()
    expect(uidsSent().slice(1)).toEqual([
      ['enqueue', ['c']],
      ['move', 'c', 2],
    ])
  })

  it('asks first when somebody else added it', async () => {
    vi.mocked(confirmAction).mockResolvedValue(null)
    await removeRoomItem('c')
    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Take out Title c?',
        body: 'NOA added it.',
      })
    )
    expect(m.callParty).not.toHaveBeenCalled()
    expect(toasts()).toEqual([])
  })

  it('points the question at the pressed cross', async () => {
    const anchor = {} as HTMLElement
    await removeRoomItem('c', anchor)
    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({ anchor })
    )
  })

  it('leaves out Undo when the place cannot be restored', async () => {
    open('listener')
    partySessionStore.setState({ order: ['a', 'b', 'd', 'c'] })
    await removeRoomItem('d')
    expect(lastToast().action).toBeUndefined()
  })
})

describe('clearing', () => {
  it('asks, then Undo restores everything but what is on, in order', async () => {
    vi.mocked(confirmAction).mockResolvedValueOnce(null)
    await clearRoomQueue()
    expect(m.callParty).not.toHaveBeenCalled()
    await clearRoomQueue()
    expect(lastToast()).toMatchObject({
      kind: 'removed',
      title: 'Room queue cleared',
    })
    gone('a', 'c', 'd')
    await pressAction()
    await settle()
    expect(uidsSent()).toEqual([
      ['clear', undefined, undefined],
      ['enqueue', ['a', 'c', 'd']],
      ['move', 'a', 0],
    ])
  })

  it('has no Undo for someone who cannot add back in place', async () => {
    open('listener')
    partySessionStore.setState((s) => ({
      rolePermissions: {
        ...s.rolePermissions,
        listener: {
          ...s.rolePermissions.listener,
          remove: 'allow',
          order: 'block',
        },
      },
    }))
    await clearRoomQueue()
    expect(lastToast().action).toBeUndefined()
  })
})

describe('an Undo the room refuses', () => {
  const failed = (from: number) => toasts().slice(from)
  const run = async () => {
    const count = toasts().length
    await pressAction()
    await settle()
    return failed(count)
  }

  it.each([400, 500, 403])('says so once on %s', async (status) => {
    await removeRoomItem('c')
    gone('c')
    m.callParty.mockResolvedValue(refuse(status))
    expect(await run()).toEqual([
      expect.objectContaining({
        kind: 'error',
        title: 'Could not undo that',
      }),
    ])
  })

  it('says so when the permission to add is gone', async () => {
    open('listener')
    partySessionStore.setState({ order: ['a', 'b', 'c', 'd'] })
    await removeRoomItem('d')
    gone('d')
    partySessionStore.setState((s) => ({
      rolePermissions: {
        ...s.rolePermissions,
        listener: { ...s.rolePermissions.listener, add: 'block' },
      },
    }))
    m.callParty.mockClear()
    expect(await run()).toEqual([
      expect.objectContaining({ title: 'Could not undo that' }),
    ])
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it('says the order was lost when only a move fails', async () => {
    await clearRoomQueue()
    gone('a', 'c', 'd')
    m.callParty.mockResolvedValueOnce(reply()).mockResolvedValue(refuse(400))
    expect(await run()).toEqual([
      expect.objectContaining({
        kind: 'error',
        title: 'Could not restore the order',
      }),
    ])
  })
})

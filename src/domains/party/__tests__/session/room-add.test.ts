/**
 * Adding from the player into a room: the real result (T30).
 *
 * @module domains/party/__tests__/session/room-add.test
 */
import { roomAdd } from '@party/session/room-add'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { toasts } from '@player/__tests__/helpers/feedback'
import { makeItem } from '@player/__tests__/helpers/queue'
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

const open = (change = {}) => {
  partySessionStore.setState(NO_SESSION)
  partySessionStore.setState(
    createRoom({ members: [createMember('me', { role: 'dj', ...change })] })
  )
}
const items = [makeItem('x'), makeItem('y')]

beforeEach(() => {
  vi.clearAllMocks()
  m.callParty.mockResolvedValue(reply())
  open()
})

describe('roomAdd', () => {
  it('answers added, and Undo takes out only those', async () => {
    const result = await roomAdd(items, false)
    expect(result.outcome).toBe('added')
    partySessionStore.setState((s) => ({
      items: { ...s.items, x: createItem('x', { addedBy: 'me' }) },
    }))
    m.callParty.mockClear()
    result.undo?.()
    await settle()
    expect(
      m.callParty.mock.calls.map(([, , body]) => body.payload.uid)
    ).toEqual(['x', 'y'])
  })

  it.each([
    ['asked', { overrides: { add: 'ask' } }, reply()],
    ['blocked', { overrides: { add: 'block' } }, reply()],
    ['failed', {}, refuse()],
    ['failed', { overrides: { add: 'ask' } }, refuse()],
  ])(
    'answers %s, quietly and with no Undo',
    async (outcome, change, answer) => {
      open(change)
      m.callParty.mockResolvedValue(answer)
      const result = await roomAdd(items, false)
      expect(result).toEqual({ outcome })
      expect(toasts()).toEqual([])
    }
  )
})

describe('a take-back the room refuses', () => {
  it('says so once', async () => {
    const result = await roomAdd(items, false)
    m.callParty.mockResolvedValue(refuse(400))
    await result.undo?.()
    await settle()
    expect(toasts()).toEqual([
      expect.objectContaining({
        kind: 'error',
        title: 'Could not undo that',
      }),
    ])
  })
})

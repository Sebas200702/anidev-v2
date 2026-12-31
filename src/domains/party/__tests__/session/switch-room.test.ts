/**
 * Going from one room to another asks first.
 *
 * @module domains/party/__tests__/session/switch-room.test
 */
import { confirmAction } from '@components/confirm'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { askToSwitch, settleDeparture } from '@party/session/switch-room'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMember, createRoom } from './support'

const m = vi.hoisted(() => ({ closeRoom: vi.fn() }))
vi.mock('@config/env')
vi.mock('@party/session/manage', () => ({ closeRoom: m.closeRoom }))
vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

const open = (role: 'host' | 'listener') => {
  partySessionStore.setState(
    createRoom({ members: [createMember('me', { role }), createMember('noa')] })
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  partySessionStore.setState(NO_SESSION)
})

describe('askToSwitch', () => {
  it('asks nothing outside a room', async () => {
    await expect(askToSwitch()).resolves.toBe('none')
    expect(confirmAction).not.toHaveBeenCalled()
  })

  it.each([
    ['listener', null, null],
    ['listener', 'confirm', 'leave'],
    ['host', 'confirm', 'leave'],
    ['host', 'close', 'close'],
  ] as const)('a %s answering %s means %s', async (role, answer, expected) => {
    open(role)
    vi.mocked(confirmAction).mockResolvedValue(answer)
    await expect(askToSwitch()).resolves.toBe(expected)
    expect(m.closeRoom).not.toHaveBeenCalled()
  })
})

describe('settleDeparture', () => {
  it('closes the room only when that was chosen', async () => {
    open('host')
    await expect(settleDeparture('leave')).resolves.toBe(true)
    expect(m.closeRoom).not.toHaveBeenCalled()
    m.closeRoom.mockResolvedValueOnce(false)
    await expect(settleDeparture('close')).resolves.toBe(false)
  })

  it('has nothing to close once the room is over', async () => {
    await expect(settleDeparture('close')).resolves.toBe(true)
    expect(m.closeRoom).not.toHaveBeenCalled()
  })
})

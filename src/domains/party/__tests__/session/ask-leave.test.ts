/**
 * Leaving a room: one question for every way out (C6, C18, C25, S8).
 *
 * @module domains/party/__tests__/session/ask-leave.test
 */
import { confirmAction } from '@components/confirm'
import { askToLeave } from '@party/session/ask-leave'
import { NO_SESSION, partySessionStore } from '@party/session/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { refuse, reply } from './feedback-support'
import { createMember, createRoom } from './support'

const m = vi.hoisted(() => ({ callParty: vi.fn() }))
vi.mock('@config/env')
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))
vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

const leave = vi.fn()
const open = (role: 'host' | 'listener', isAlone = false) => {
  partySessionStore.setState(NO_SESSION)
  partySessionStore.setState(
    createRoom({
      members: [
        createMember('me', { role }),
        ...(isAlone ? [] : [createMember('noa')]),
      ],
    })
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  m.callParty.mockResolvedValue(reply())
})

describe('askToLeave', () => {
  it('asks a guest, and stays on cancel', async () => {
    open('listener')
    vi.mocked(confirmAction).mockResolvedValue(null)
    await expect(askToLeave(leave)).resolves.toBe(false)
    expect(confirmAction).toHaveBeenCalledWith({
      anchor: undefined,
      title: 'Leave the room?',
      body: 'The party goes on without you.',
      confirmLabel: 'Leave',
      cancelLabel: 'Stay',
      tone: 'default',
    })
    expect(leave).not.toHaveBeenCalled()
  })

  it('lets a guest go once confirmed', async () => {
    open('listener')
    vi.mocked(confirmAction).mockResolvedValue('confirm')
    await expect(askToLeave(leave)).resolves.toBe(true)
    expect(leave).toHaveBeenCalledOnce()
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it('asks the host, naming the heir, and stays on cancel', async () => {
    open('host')
    vi.mocked(confirmAction).mockResolvedValue(null)
    const anchor = {} as HTMLElement
    await expect(askToLeave(leave, anchor)).resolves.toBe(false)
    expect(confirmAction).toHaveBeenCalledWith({
      anchor,
      title: 'Leave the room?',
      body: 'NOA becomes host and the party goes on. Closing ends it for all 2.',
      confirmLabel: 'Leave, NOA hosts',
      cancelLabel: 'Stay',
      tone: 'default',
      alternatives: [{ id: 'close', label: 'Close for everyone' }],
    })
    expect(leave).not.toHaveBeenCalled()
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it('hands over', async () => {
    open('host')
    vi.mocked(confirmAction).mockResolvedValue('confirm')
    await askToLeave(leave)
    expect(leave).toHaveBeenCalledOnce()
    expect(m.callParty).not.toHaveBeenCalled()
  })

  it('closes for everyone, and stays when the close fails', async () => {
    open('host')
    vi.mocked(confirmAction).mockResolvedValue('close')
    m.callParty.mockResolvedValueOnce(refuse())
    await expect(askToLeave(leave)).resolves.toBe(false)
    expect(leave).not.toHaveBeenCalled()
    await expect(askToLeave(leave)).resolves.toBe(true)
    expect(m.callParty).toHaveBeenLastCalledWith(
      'POST',
      '/ABCDEFGH/close',
      undefined
    )
    expect(leave).toHaveBeenCalledOnce()
  })

  it('tells a lone host the room closes', async () => {
    open('host', true)
    vi.mocked(confirmAction).mockResolvedValue('confirm')
    await askToLeave(leave)
    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        body: 'Nobody else is here, so the room closes when you go.',
        confirmLabel: 'Leave and close it',
        alternatives: undefined,
        tone: 'danger',
      })
    )
  })
})

// @vitest-environment happy-dom
import { CopyInvite } from '@party/components/PeopleTab/CopyInvite'
import { PeopleTab } from '@party/components/PeopleTab/PeopleTab'
import { closeRoom } from '@party/session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  advance,
  makeMember,
  mount,
  press,
  setRoom,
  unmountAll,
} from './ui-support'

vi.mock('@config/env')
vi.mock('@party/session', async () =>
  (await import('./ui-support')).sessionMock()
)
vi.mock('@party/components/PeopleTab/PhoneRules', () => ({
  PhoneRules: () => <div data-phone-rules />,
}))
vi.mock('@party/components/PeopleTab/PersonControls', () => ({
  PersonControls: () => <i data-controls />,
}))

const writeText = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  })
})
afterEach(async () => {
  vi.useRealTimers()
  await unmountAll()
})

const room = (myRole: 'host' | 'listener') =>
  setRoom({
    code: 'ABC',
    userId: 'me',
    members: [
      makeMember({ userId: 'x', name: 'Zoe', joinedAt: '2026-01-01T12:00Z' }),
      makeMember({ userId: 'y', name: 'Yan', joinedAt: '2026-01-01T09:00Z' }),
      makeMember({ userId: 'me', name: 'Me', role: myRole }),
    ],
  })

describe('CopyInvite', () => {
  it('copies the room link, says so, and goes back to normal', async () => {
    writeText.mockResolvedValue(undefined)
    room('host')
    const host = await mount(<CopyInvite />)
    expect(host.textContent).toBe('Copy invite link')
    await press(host.querySelector('button'))
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/party/ABC`)
    expect(host.textContent).toBe('Copied')
    await advance(2100)
    expect(host.textContent).toBe('Copy invite link')
  })

  it('says when it could not copy', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    room('host')
    const host = await mount(<CopyInvite />)
    await press(host.querySelector('button'))
    expect(host.textContent).toBe('Not copied')
  })
})

describe('PeopleTab', () => {
  it('lists the host first and gives a listener no controls', async () => {
    room('listener')
    setRoom({
      members: [
        makeMember({ userId: 'x', name: 'Zoe' }),
        makeMember({ userId: 'me', name: 'Me' }),
        makeMember({ userId: 'h', name: 'Boss', role: 'host' }),
      ],
    })
    const host = await mount(<PeopleTab onOpen={vi.fn()} />)
    const rows = [...host.querySelectorAll('li')]
    expect(rows.map((row) => row.textContent)[0]).toContain('Boss')
    expect(rows).toHaveLength(3)
    expect(host.querySelector('[data-phone-rules]')).toBeNull()
    expect(host.querySelector('[data-controls]')).toBeNull()
    expect(host.textContent).not.toContain('Close room')
  })

  it('gives the host the rules, the heir, the invite and the way to close', async () => {
    room('host')
    const host = await mount(<PeopleTab onOpen={vi.fn()} />)
    expect(host.querySelector('[data-phone-rules]')).not.toBeNull()
    expect(host.textContent).toContain(
      "If you leave, Yan becomes host: they've been here the longest."
    )
    expect(host.textContent).toContain('Room permissions')
    expect(host.textContent).toContain('Copy invite link')
    expect(host.querySelectorAll('[data-controls]')).toHaveLength(2)
    const close = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Close room for everyone'
    )
    await press(close)
    expect(closeRoom).not.toHaveBeenCalled()
    await press(close)
    expect(closeRoom).toHaveBeenCalledTimes(1)
  })

  it('has no heir line when the host is alone', async () => {
    setRoom({
      userId: 'me',
      members: [makeMember({ userId: 'me', name: 'Me', role: 'host' })],
    })
    const host = await mount(<PeopleTab onOpen={vi.fn()} />)
    expect(host.textContent).not.toContain('becomes host')
  })
})

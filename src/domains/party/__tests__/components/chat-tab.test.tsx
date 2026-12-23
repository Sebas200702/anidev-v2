// @vitest-environment happy-dom
import { ChatRules } from '@party/components/ChatTab/ChatRules'
import { ChatTab } from '@party/components/ChatTab/ChatTab'
import { setChatMode, setChatOpen, setMemberChat } from '@party/session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeMember, mount, press, setRoom, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@party/session', async () =>
  (await import('./ui-support')).sessionMock()
)
vi.mock('@party/components/ChatTab/ChatBox', () => ({
  ChatBox: () => <div data-box />,
}))

beforeEach(() => vi.clearAllMocks())
afterEach(unmountAll)

const people = (myRole: 'host' | 'listener') => [
  makeMember({
    userId: 'h',
    name: 'Boss',
    role: myRole === 'host' ? 'host' : 'host',
  }),
  makeMember({ userId: 'me', name: 'Me', role: myRole }),
  makeMember({ userId: 'u1', name: 'Mika' }),
]

describe('ChatTab', () => {
  it('tells a listener the host switched the chat off', async () => {
    setRoom({ userId: 'u1', members: people('listener'), chatMode: 'off' })
    const host = await mount(<ChatTab />)
    expect(host.textContent).toContain('The chat is off')
    expect(host.textContent).toContain('Boss switched it off for everyone.')
    expect(host.querySelector('[data-box]')).toBeNull()
  })

  it('tells the host the chat is off, with the rules to turn it on', async () => {
    setRoom({
      userId: 'h',
      members: [makeMember({ userId: 'h', role: 'host', name: 'Boss' })],
      chatMode: 'off',
    })
    const host = await mount(<ChatTab />)
    expect(host.textContent).toContain(
      'Nobody can read or write until you switch it back on.'
    )
    expect(host.textContent).toContain('Who can write')
  })

  it('shows the box to whoever may write and marks the chat open', async () => {
    setRoom({ userId: 'u1', members: people('listener'), chatMode: 'everyone' })
    const host = await mount(<ChatTab />)
    expect(host.querySelector('[data-box]')).not.toBeNull()
    expect(setChatOpen).toHaveBeenCalledWith(true)
    await unmountAll()
    expect(setChatOpen).toHaveBeenLastCalledWith(false)
  })

  it('lets a listener only read when the host picks who writes', async () => {
    setRoom({ userId: 'u1', members: people('listener'), chatMode: 'picked' })
    const host = await mount(<ChatTab />)
    expect(host.querySelector('[data-box]')).toBeNull()
    expect(host.textContent).toContain('Boss picks who writes here.')
    expect(host.textContent).toContain('You can read everything.')
  })
})

describe('ChatRules', () => {
  const room = (chatMode: 'everyone' | 'picked', others: string[]) =>
    setRoom({
      chatMode,
      members: [
        makeMember({ userId: 'h', role: 'host', name: 'Boss' }),
        ...others.map((name) => makeMember({ userId: name, name })),
      ],
    })

  it('changes who can write', async () => {
    room('everyone', [])
    const host = await mount(<ChatRules />)
    expect(host.querySelector('ul')).toBeNull()
    await press(host.querySelector('input[value="picked"]'))
    expect(setChatMode).toHaveBeenCalledWith('picked')
  })

  it('explains an empty room when picking', async () => {
    room('picked', [])
    const host = await mount(<ChatRules />)
    expect(host.textContent).toContain('Whoever comes in reads along')
  })

  it('lists everyone but the host, with a switch each', async () => {
    room('picked', ['Ann', 'Bob'])
    const host = await mount(<ChatRules />)
    expect(host.textContent).toContain('Everyone else reads along.')
    expect(host.querySelectorAll('li')).toHaveLength(2)
    const toggle = host.querySelector('[aria-label="Ann can write"]')
    expect(toggle?.getAttribute('aria-checked')).toBe('false')
    await press(toggle)
    expect(setMemberChat).toHaveBeenCalledWith('Ann', true)
  })
})

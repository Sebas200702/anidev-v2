// @vitest-environment happy-dom
import { PersonPanel } from '@party/components/PeopleTab/PersonPanel'
import {
  changeMemberRole,
  handOverRoom,
  resetPermissions,
  setMemberChat,
  takeOutMember,
} from '@party/session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeMember, mount, press, setRoom, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@party/session', async () =>
  (await import('./ui-support')).sessionMock()
)
vi.mock('@party/components/PeopleTab/PersonLevels', () => ({
  PersonLevels: () => <div data-levels />,
}))

beforeEach(() => vi.clearAllMocks())
afterEach(unmountAll)

const byLabel = (host: HTMLElement, label: string) =>
  host.querySelector(`[aria-label="${label}"]`)

describe('PersonPanel', () => {
  it('renders nothing for the host', async () => {
    const host = await mount(
      <PersonPanel member={makeMember({ role: 'host' })} onBack={vi.fn()} />
    )
    expect(host.innerHTML).toBe('')
  })

  it('says a person is the same as their role, with no undo', async () => {
    const host = await mount(
      <PersonPanel member={makeMember({ role: 'dj' })} onBack={vi.fn()} />
    )
    expect(host.textContent).toContain('Same as every DJ')
    expect(byLabel(host, 'Undo the changes of Mika')).toBeNull()
    expect(host.querySelector('[data-levels]')).not.toBeNull()
  })

  it('counts changes and undoes them', async () => {
    const host = await mount(
      <PersonPanel
        member={makeMember({ overrides: { add: 'block', play: 'allow' } })}
        onBack={vi.fn()}
      />
    )
    expect(host.textContent).toContain('2 changes from the role')
    await press(byLabel(host, 'Undo the changes of Mika'))
    expect(resetPermissions).toHaveBeenCalledWith('u1')
  })

  it('uses the singular for one change', async () => {
    const host = await mount(
      <PersonPanel
        member={makeMember({ overrides: { add: 'block' } })}
        onBack={vi.fn()}
      />
    )
    expect(host.textContent).toContain('1 change from the role')
  })

  it('goes back and changes the role', async () => {
    const onBack = vi.fn()
    const host = await mount(
      <PersonPanel member={makeMember()} onBack={onBack} />
    )
    await press(host.querySelector('button'))
    expect(onBack).toHaveBeenCalled()
    await press(host.querySelector('input[value="dj"]'))
    expect(changeMemberRole).toHaveBeenCalledWith('u1', 'dj')
  })

  it('toggles who writes in the chat', async () => {
    const host = await mount(
      <PersonPanel member={makeMember()} onBack={vi.fn()} />
    )
    const toggle = byLabel(host, 'Mika can write in the chat')
    expect(toggle?.getAttribute('aria-checked')).toBe('true')
    await press(toggle)
    expect(setMemberChat).toHaveBeenCalledWith('u1', false)
  })

  it('disables the chat switch when the chat is off', async () => {
    setRoom({ chatMode: 'off' })
    const host = await mount(
      <PersonPanel member={makeMember()} onBack={vi.fn()} />
    )
    expect(host.textContent).toContain('The chat is off')
    expect(
      byLabel(host, 'Mika can write in the chat')?.hasAttribute('disabled')
    ).toBe(true)
  })

  it('hands the room over or removes through the question', async () => {
    const host = await mount(
      <PersonPanel member={makeMember()} onBack={vi.fn()} />
    )
    const buttons = [...host.querySelectorAll('button')]
    const hand = buttons.find((b) => b.textContent === 'Make host')
    const remove = buttons.find((b) => b.textContent === 'Remove from room')
    await press(hand)
    expect(handOverRoom).toHaveBeenCalledWith('u1', hand)
    await press(remove)
    expect(takeOutMember).toHaveBeenCalledWith('u1', remove)
  })
})

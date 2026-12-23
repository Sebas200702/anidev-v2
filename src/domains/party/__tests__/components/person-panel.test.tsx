// @vitest-environment happy-dom
import { PersonPanel } from '@party/components/PeopleTab/PersonPanel'
import {
  makeHost,
  removeMember,
  resetMemberLevels,
  setMemberChat,
  setMemberRole,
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
    expect(resetMemberLevels).toHaveBeenCalledWith('u1')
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
    expect(setMemberRole).toHaveBeenCalledWith('u1', 'dj')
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

  it('asks twice before handing the room over or removing', async () => {
    const host = await mount(
      <PersonPanel member={makeMember()} onBack={vi.fn()} />
    )
    const buttons = [...host.querySelectorAll('button')]
    const hand = buttons.find((b) => b.textContent === 'Make host')
    const remove = buttons.find((b) => b.textContent === 'Remove from room')
    await press(hand)
    expect(hand?.textContent).toBe('Hand the room to Mika?')
    expect(makeHost).not.toHaveBeenCalled()
    await press(hand)
    expect(makeHost).toHaveBeenCalledWith('u1')
    await press(remove)
    await press(remove)
    expect(removeMember).toHaveBeenCalledWith('u1')
  })
})

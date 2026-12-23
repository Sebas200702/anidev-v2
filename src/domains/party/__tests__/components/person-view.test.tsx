// @vitest-environment happy-dom
import { PersonView } from '@party/components/PeopleTab/PersonView'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { makeMember, mount, setRoom, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@party/session', async () =>
  (await import('./ui-support')).sessionMock()
)
const phone = vi.hoisted(() => ({ value: false }))
vi.mock('@hooks/use-media-query', () => ({
  useMediaQuery: () => phone.value,
}))
vi.mock('@party/components/PeopleTab/PersonPanel', () => ({
  PersonPanel: ({ member }: { member: { name: string } }) => (
    <div data-panel>{member.name}</div>
  ),
}))

const showModal = vi.fn()
const close = vi.fn()

beforeEach(() => {
  phone.value = false
  showModal.mockClear()
  close.mockClear()
  HTMLDialogElement.prototype.showModal = showModal
  HTMLDialogElement.prototype.close = close
  setRoom({
    members: [
      makeMember({ userId: 'h', role: 'host', name: 'Boss' }),
      makeMember({ userId: 'u1' }),
    ],
  })
})
afterEach(unmountAll)

describe('PersonView', () => {
  it('shows the panel beside the list on a wide screen', async () => {
    const host = await mount(<PersonView userId="u1" onBack={vi.fn()} />)
    expect(host.querySelector('[data-panel]')?.textContent).toBe('Mika')
    expect(host.querySelector('dialog')).toBeNull()
  })

  it.each(['h', 'ghost'])('shows nothing for %s', async (userId) => {
    const host = await mount(<PersonView userId={userId} onBack={vi.fn()} />)
    expect(host.innerHTML).toBe('')
  })

  it('opens a sheet on a phone, closed by touching outside', async () => {
    phone.value = true
    const onBack = vi.fn()
    const host = await mount(<PersonView userId="u1" onBack={onBack} />)
    const dialog = host.querySelector('dialog') as HTMLDialogElement
    expect(showModal).toHaveBeenCalled()
    expect(dialog.getAttribute('aria-label')).toBe('Permissions of Mika')
    await act(async () => {
      dialog
        .querySelector('[data-panel]')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(close).not.toHaveBeenCalled()
    await act(async () => {
      dialog.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(close).toHaveBeenCalledTimes(1)
    await act(async () => {
      dialog.dispatchEvent(new Event('close'))
    })
    expect(onBack).toHaveBeenCalled()
  })
})

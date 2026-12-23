// @vitest-environment happy-dom
import { RoomRules } from '@party/components/RoomRules/RoomRules'
import { setRoleLevels } from '@party/session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, press, unmountAll } from './ui-support'

vi.mock('@config/env')
vi.mock('@party/session', async () =>
  (await import('./ui-support')).sessionMock()
)
const phone = vi.hoisted(() => ({ value: false }))
vi.mock('@hooks/use-media-query', () => ({ useMediaQuery: () => phone.value }))
vi.mock('@party/components/RoomHeader', () => ({
  RULES_HASH: '#permissions',
  RULES_MODAL_ID: 'party-room-rules',
}))
vi.mock('@party/components/LevelPicker', () => ({
  LevelLegend: () => <i data-legend />,
}))
vi.mock('@party/components/RoomRules/PresetCards', () => ({
  PresetCards: ({
    current,
    onChange,
  }: {
    current?: string
    onChange: (id: string) => void
  }) => (
    <button
      type="button"
      data-presets={current}
      onClick={() => onChange('ask')}
    >
      presets
    </button>
  ),
}))
vi.mock('@party/components/PermissionTable', () => ({
  PermissionTable: ({
    onChange,
  }: {
    onChange: (of: string, name: string, level: string) => void
  }) => (
    <button
      type="button"
      data-table
      onClick={() => onChange('dj', 'skip', 'ask')}
    >
      table
    </button>
  ),
  RoleLevels: ({
    label,
    onChange,
  }: {
    label: string
    onChange: (name: string, level: string) => void
  }) => (
    <button
      type="button"
      data-role-levels={label}
      onClick={() => onChange('add', 'block')}
    >
      levels
    </button>
  ),
}))

beforeEach(() => {
  vi.clearAllMocks()
  phone.value = false
  history.replaceState(null, '', '/party/ABC')
})
afterEach(unmountAll)

describe('RoomRules', () => {
  it('sets a listener preset from the cards on a wide screen', async () => {
    const host = await mount(<RoomRules />)
    expect(host.querySelector('[data-role-levels]')).toBeNull()
    await press(host.querySelector('[data-presets]'))
    expect(setRoleLevels).toHaveBeenCalledWith({
      listener: expect.objectContaining({ add: expect.any(String) }),
    })
    expect(host.textContent).toContain('Applies right away.')
  })

  it('sets one permission of one role from the table', async () => {
    const host = await mount(<RoomRules />)
    await press(host.querySelector('[data-table]'))
    expect(setRoleLevels).toHaveBeenCalledWith({ dj: { skip: 'ask' } })
  })

  it('shows one role at a time on a phone and switches it', async () => {
    phone.value = true
    const host = await mount(<RoomRules />)
    expect(host.querySelector('[data-table]')).toBeNull()
    expect(
      host.querySelector('[data-role-levels]')?.getAttribute('data-role-levels')
    ).toBe('listener')
    await press(host.querySelector('input[value="dj"]'))
    const levels = host.querySelector('[data-role-levels]')
    expect(levels?.getAttribute('data-role-levels')).toBe('dj')
    await press(levels)
    expect(setRoleLevels).toHaveBeenCalledWith({ dj: { add: 'block' } })
  })

  it('opens the dialog when it arrives on the permissions hash', async () => {
    const dialog = document.createElement('dialog')
    dialog.id = 'party-room-rules'
    dialog.showModal = vi.fn()
    document.body.append(dialog)
    history.replaceState(null, '', '/party/ABC#permissions')
    await mount(<RoomRules />)
    expect(dialog.showModal).toHaveBeenCalled()
    expect(location.hash).toBe('')
    dialog.remove()
  })

  it('does not touch the address without the hash', async () => {
    const replace = vi.spyOn(history, 'replaceState')
    await mount(<RoomRules />)
    expect(replace).not.toHaveBeenCalled()
    replace.mockRestore()
  })
})

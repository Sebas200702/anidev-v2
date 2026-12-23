import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// happy-dom cannot resolve `astro:transitions/client`: install its globals on
// the node environment instead.
const m = vi.hoisted(() => {
  const { Window } = require('happy-dom')
  const win = new Window({ url: 'http://localhost/' })
  vi.stubGlobal('window', win)
  for (const name of [
    'document',
    'location',
    'Event',
    'FormData',
    'HTMLElement',
    'HTMLInputElement',
    'HTMLDialogElement',
    'MutationObserver',
    'Image',
  ])
    vi.stubGlobal(name, win[name])
  return {
    callParty: vi.fn(),
    navigate: vi.fn(),
    openModal: vi.fn(),
    startParty: vi.fn(),
    readPlayerStart: vi.fn(),
    showPlayerStart: vi.fn(),
  }
})
vi.mock('astro:transitions/client', () => ({ navigate: m.navigate }))
vi.mock('@components/modal', () => ({ openModal: m.openModal }))
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@party/session', () => ({ startParty: m.startParty }))
vi.mock('@party/components/room-surfaces', () => ({}))
vi.mock('@party/components/create-room/player-start', () => ({
  readPlayerStart: m.readPlayerStart,
  showPlayerStart: m.showPlayerStart,
}))

import { initCreateRoom } from '@party/components/create-room/script'
import { checked, mount, pick, submit, text } from './create-room-support'
import { PARTY_PERMISSIONS } from '@party/constants'

beforeEach(() => {
  vi.resetAllMocks()
  m.readPlayerStart.mockReturnValue(null)
  location.hash = ''
})
afterEach(() => {
  document.body.innerHTML = ''
})

describe('initCreateRoom form', () => {
  it('does nothing without the form or the dialog', () => {
    expect(initCreateRoom()).toBeUndefined()
    document.body.innerHTML = '<form data-create-room></form>'
    expect(initCreateRoom()).toBeUndefined()
  })

  it('shows the password field only for a password room', () => {
    const { form } = mount()
    initCreateRoom()
    pick(form, 'accessType', 'password')
    expect(text('[data-password-field]').hidden).toBe(false)
    pick(form, 'accessType', 'public')
    expect(text('[data-password-field]').hidden).toBe(true)
  })

  it('moves the table with the quick setup and back', () => {
    const { form } = mount()
    initCreateRoom()
    pick(form, 'preset', 'open')
    for (const name of PARTY_PERMISSIONS)
      expect(checked(form, `listener.${name}`)).toBe('allow')
    pick(form, 'preset', 'watch')
    for (const name of PARTY_PERMISSIONS)
      expect(checked(form, `listener.${name}`)).toBe('block')
    // Changing one row away from any setup clears the quick setup.
    const [first] = PARTY_PERMISSIONS
    pick(form, `listener.${first}`, 'allow')
    expect(checked(form, 'preset')).toBeUndefined()
    pick(form, `listener.${first}`, 'block')
    expect(checked(form, 'preset')).toBe('watch')
  })

  it('shows what is missing and keeps the form from sending', async () => {
    const { form } = mount()
    initCreateRoom()
    ;(form.querySelector('[name="name"]') as HTMLInputElement).value = ' '
    pick(form, 'accessType', 'password')
    await submit(form)
    expect(text('[data-field="name"]').dataset.state).toBe('error')
    expect(text('[data-field="name"] [data-field-error]').textContent).toBe(
      'Give the room a name'
    )
    expect(text('[data-field="password"]').dataset.state).toBe('error')
    expect(m.callParty).not.toHaveBeenCalled()
  })
})

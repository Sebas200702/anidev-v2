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
    askToSwitch: vi.fn(),
    readPlayerStart: vi.fn(),
    showPlayerStart: vi.fn(),
  }
})
vi.mock('astro:transitions/client', () => ({ navigate: m.navigate }))
vi.mock('@components/modal', () => ({ openModal: m.openModal }))
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('@party/session', () => ({
  startParty: m.startParty,
  askToSwitch: m.askToSwitch,
}))
vi.mock('@party/components/room-surfaces', () => ({}))
vi.mock('@party/components/create-room/player-start', () => ({
  readPlayerStart: m.readPlayerStart,
  showPlayerStart: m.showPlayerStart,
}))

import {
  initCreateRoom,
  openFromAddress,
} from '@party/components/create-room/script'
import { mount, pick, submit, text } from './create-room-support'

beforeEach(() => {
  vi.resetAllMocks()
  m.askToSwitch.mockResolvedValue('none')
  m.readPlayerStart.mockReturnValue(null)
  location.hash = ''
})
afterEach(() => {
  document.body.innerHTML = ''
})

describe('initCreateRoom submit', () => {
  it.each([
    [
      { code: 'PARTY_ROOM_LIMIT_EXCEEDED', status: 409 },
      'You already have 3 rooms open. Close one first.',
    ],
    [{ status: 401 }, 'Sign in to open a room.'],
    [{ status: 500 }, 'The room could not be opened. Try again.'],
  ])(
    'tells the failure %j without leaving the page',
    async (answer, message) => {
      const { form } = mount()
      initCreateRoom()
      m.callParty.mockResolvedValue({ isOk: false, data: null, ...answer })
      await submit(form)
      expect(text('[data-create-error]').textContent).toBe(message)
      expect(text('[data-create-error]').hidden).toBe(false)
      expect(
        form.querySelector<HTMLButtonElement>('[type=submit]')?.disabled
      ).toBe(false)
      expect(m.navigate).not.toHaveBeenCalled()
    }
  )

  it('opens the room and goes there, clearing an old error', async () => {
    const { form } = mount()
    initCreateRoom()
    m.callParty.mockResolvedValue({
      isOk: true,
      status: 201,
      data: { code: 'NEW' },
    })
    await submit(form)
    expect(m.callParty).toHaveBeenCalledWith(
      'POST',
      '',
      expect.objectContaining({ name: 'Club', accessType: 'public' })
    )
    expect(m.navigate).toHaveBeenCalledWith('/party/NEW')
    expect(text('[data-create-error]').hidden).toBe(true)
    expect(m.startParty).not.toHaveBeenCalled()
  })

  it('brings the player queue along when asked', async () => {
    const { form } = mount()
    initCreateRoom()
    const start = { items: [{ uid: 'a' }], position: 5 }
    m.readPlayerStart.mockReturnValue(start)
    m.callParty.mockResolvedValue({
      isOk: true,
      status: 201,
      data: { code: 'NEW' },
    })
    ;(form.querySelector('[name="bringQueue"]') as HTMLInputElement).checked =
      true
    await submit(form)
    expect(m.startParty).toHaveBeenCalledWith('NEW', start, 'none')
    expect(m.navigate).toHaveBeenCalledWith('/party/NEW')
  })

  it('opens no room when they would rather stay in theirs', async () => {
    const { form } = mount()
    initCreateRoom()
    m.askToSwitch.mockResolvedValue(null)
    await submit(form)
    expect(m.callParty).not.toHaveBeenCalled()
    expect(m.navigate).not.toHaveBeenCalled()
  })

  it('moves into the new room once they agreed to leave', async () => {
    const { form } = mount()
    initCreateRoom()
    m.askToSwitch.mockResolvedValue('leave')
    m.callParty.mockResolvedValue({ status: 201, data: { code: 'NEW' } })
    await submit(form)
    expect(m.startParty).toHaveBeenCalledWith(
      'NEW',
      { items: [], position: 0 },
      'leave'
    )
  })

  it('refreshes the player row when the dialog opens, and cleans up', async () => {
    const { form, dialog } = mount()
    const cleanup = initCreateRoom()
    dialog.setAttribute('open', '')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(m.showPlayerStart).toHaveBeenCalledWith(form)
    cleanup?.()
    m.showPlayerStart.mockClear()
    dialog.removeAttribute('open')
    dialog.setAttribute('open', '')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(m.showPlayerStart).not.toHaveBeenCalled()
    pick(form, 'accessType', 'password')
    expect(text('[data-password-field]').hidden).toBe(true)
  })

  it('opens the dialog on arrival when the address asks for it', () => {
    const { dialog } = mount()
    openFromAddress()
    expect(m.openModal).not.toHaveBeenCalled()
    location.hash = '#create'
    openFromAddress()
    expect(m.openModal).toHaveBeenCalledWith(dialog)
  })
})

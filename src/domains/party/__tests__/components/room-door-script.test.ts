import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// happy-dom cannot resolve `astro:transitions/client`: install its globals on
// the node environment instead.
const m = vi.hoisted(() => {
  const { Window } = require('happy-dom')
  const win = new Window({ url: 'http://localhost/' })
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('Event', win.Event)
  return { callParty: vi.fn(), navigate: vi.fn() }
})
vi.mock('@party/session/api', () => ({ callParty: m.callParty }))
vi.mock('astro:transitions/client', () => ({ navigate: m.navigate }))

import { initRoomDoor } from '@party/components/room-door/script'

const mount = (withInput: boolean, code = 'ABC') => {
  document.body.innerHTML = `<form data-room-door data-code="${code}">
    ${withInput ? '<input type="password" value="pw">' : ''}
    <button>Go</button><p data-door-error hidden></p></form>`
  return document.querySelector('form') as HTMLFormElement
}
const submit = async (form: HTMLFormElement) => {
  form.dispatchEvent(new Event('submit', { cancelable: true }))
  await vi.waitFor(() => expect(m.callParty).toHaveBeenCalled())
  await new Promise((resolve) => setTimeout(resolve, 0))
}
const error = () => document.querySelector<HTMLElement>('[data-door-error]')

beforeEach(() => vi.resetAllMocks())
afterEach(() => {
  document.body.innerHTML = ''
})

describe('initRoomDoor', () => {
  it('does nothing without a door or a code', () => {
    document.body.innerHTML = ''
    expect(initRoomDoor()).toBeUndefined()
    document.body.innerHTML = '<form data-room-door></form>'
    expect(initRoomDoor()).toBeUndefined()
  })

  it('joins with the password and replaces the page on success', async () => {
    const form = mount(true)
    initRoomDoor()
    m.callParty.mockResolvedValue({ isOk: true, status: 200, data: {} })
    await submit(form)
    expect(m.callParty).toHaveBeenCalledWith('POST', '/ABC/join', {
      password: 'pw',
    })
    expect(m.navigate).toHaveBeenCalledWith('/party/ABC', {
      history: 'replace',
    })
  })

  it('joins with an empty body when the room has no password', async () => {
    const form = mount(false)
    initRoomDoor()
    m.callParty.mockResolvedValue({ isOk: true, status: 200, data: {} })
    await submit(form)
    expect(m.callParty).toHaveBeenCalledWith('POST', '/ABC/join', {})
  })

  it.each([
    [{ status: 404 }, true, 'This room just closed.'],
    [
      { status: 409, code: 'PARTY_ROOM_CLOSED' },
      true,
      'This room just closed.',
    ],
    [{ status: 401 }, true, 'Sign in to go in.'],
    [{ status: 429 }, true, 'Too many tries. Wait a few minutes.'],
    [
      { status: 403 },
      true,
      'That is not the password. Ask whoever invited you.',
    ],
    [{ status: 403 }, false, 'You cannot go into this room.'],
    [{ status: 500 }, true, 'That did not work. Try again.'],
  ])('explains %j (password: %s)', async (answer, hasPassword, message) => {
    const form = mount(hasPassword)
    initRoomDoor()
    m.callParty.mockResolvedValue({ isOk: false, data: null, ...answer })
    await submit(form)
    expect(error()?.textContent).toBe(message)
    expect(error()?.hidden).toBe(false)
    expect(form.querySelector('button')?.disabled).toBe(false)
    expect(m.navigate).not.toHaveBeenCalled()
  })

  it('stops listening once cleaned up', () => {
    const form = mount(true)
    const cleanup = initRoomDoor()
    cleanup?.()
    form.dispatchEvent(new Event('submit', { cancelable: true }))
    expect(m.callParty).not.toHaveBeenCalled()
  })
})

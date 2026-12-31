/**
 * A room opened from the ticket starts with the page it was printed for.
 *
 * @module domains/party/__tests__/components/create-room-start-path
 */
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
  ])
    vi.stubGlobal(name, win[name])
  return {
    callParty: vi.fn(),
    navigate: vi.fn(),
    startParty: vi.fn(),
    askToSwitch: vi.fn(),
    readPlayerStart: vi.fn(),
    showPlayerStart: vi.fn(),
  }
})
vi.mock('astro:transitions/client', () => ({ navigate: m.navigate }))
vi.mock('@components/modal', () => ({ openModal: vi.fn() }))
vi.mock('@components/toaster', () => ({ toast: vi.fn() }))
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

import { initCreateRoom } from '@party/components/create-room/script'
import { mount, submit } from './create-room-support'

beforeEach(() => {
  vi.resetAllMocks()
  m.askToSwitch.mockResolvedValue('none')
  m.callParty.mockResolvedValue({ status: 201, data: { code: 'ABCD1234' } })
})
afterEach(() => {
  document.body.innerHTML = ''
})

describe('a start path on the create form', () => {
  it('opens that page in the new room instead of the player queue', async () => {
    const { form } = mount()
    m.readPlayerStart.mockReturnValue({ items: [{}], position: 3 })
    ;(form.querySelector('[name="bringQueue"]') as HTMLInputElement).checked =
      true
    form.dataset.startPath = '/music/7'
    initCreateRoom()
    await submit(form)
    await vi.waitFor(() => expect(m.navigate).toHaveBeenCalled())
    expect(m.startParty).toHaveBeenCalledWith(
      'ABCD1234',
      { items: [], position: 0 },
      'none'
    )
    expect(m.callParty).toHaveBeenCalledWith('POST', '/ABCD1234/open', {
      path: '/music/7',
    })
  })

  it('hides the player row while the dialog has one', async () => {
    const { form, dialog } = mount()
    form.insertAdjacentHTML(
      'beforeend',
      '<fieldset data-start-with></fieldset>'
    )
    form.dataset.startPath = '/music/7'
    initCreateRoom()
    dialog.setAttribute('open', '')
    const row = form.querySelector<HTMLElement>('[data-start-with]')
    await vi.waitFor(() => expect(row?.hidden).toBe(true))
    expect(m.showPlayerStart).not.toHaveBeenCalled()
  })
})

// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ shareLink: vi.fn() }))
vi.mock('@components/share-button/helpers', () => ({ shareLink: m.shareLink }))

import { initRoomTicket } from '@party/components/room-ticket/script'

const toastInvite = vi.hoisted(() => vi.fn())
vi.mock('@party/utils/toast-invite', () => ({ toastInvite }))

const mount = () => {
  document.body.innerHTML = `<div data-room-ticket data-code="XYZ" data-name="Club">
    <button data-ticket-copy><span>Copy link</span></button>
    <button data-ticket-share>Share</button></div>`
}
const q = (selector: string) => document.querySelector<HTMLElement>(selector)

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('initRoomTicket', () => {
  it('does nothing without a ticket', () => {
    expect(initRoomTicket()).toBeUndefined()
  })

  it.each(['copied', 'failed'])(
    'copies the room link and says it %s, keeping its label',
    async (outcome) => {
      mount()
      initRoomTicket()
      m.shareLink.mockResolvedValue(outcome)
      q('[data-ticket-copy]')?.click()
      await vi.advanceTimersByTimeAsync(0)
      expect(m.shareLink.mock.calls[0]).toEqual([
        { title: 'Club - AniParty', url: `${location.origin}/party/XYZ` },
        { clipboard: navigator.clipboard },
      ])
      expect(toastInvite).toHaveBeenCalledWith(outcome)
      expect(q('[data-ticket-copy]')?.textContent).toBe('Copy link')
    }
  )

  it('shows the share button only where the native sheet exists', () => {
    mount()
    initRoomTicket()
    expect(q('[data-ticket-share]')?.hidden).toBe(true)
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn() })
    mount()
    initRoomTicket()
    expect(q('[data-ticket-share]')?.hidden).toBe(false)
    vi.unstubAllGlobals()
  })

  it('shares through the navigator and stops after cleanup', async () => {
    mount()
    const cleanup = initRoomTicket()
    m.shareLink.mockResolvedValue('shared')
    q('[data-ticket-share]')?.click()
    expect(m.shareLink).toHaveBeenCalledWith(expect.any(Object), navigator)
    cleanup?.()
    m.shareLink.mockClear()
    q('[data-ticket-share]')?.click()
    q('[data-ticket-copy]')?.click()
    expect(m.shareLink).not.toHaveBeenCalled()
  })

  it('works with a bare ticket', () => {
    document.body.innerHTML = '<div data-room-ticket></div>'
    expect(() => initRoomTicket()?.()).not.toThrow()
  })
})

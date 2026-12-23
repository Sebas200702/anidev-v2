// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ shareLink: vi.fn() }))
vi.mock('@components/share-button/helpers', () => ({ shareLink: m.shareLink }))

import { initRoomTicket } from '@party/components/room-ticket/script'

const mount = () => {
  document.body.innerHTML = `<div data-room-ticket data-code="XYZ" data-name="Club">
    <button data-ticket-copy><span data-ticket-text>Copy link</span></button>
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

  it('copies the room link, says so, then goes back to its label', async () => {
    mount()
    initRoomTicket()
    m.shareLink.mockResolvedValue('copied')
    q('[data-ticket-copy]')?.click()
    await vi.advanceTimersByTimeAsync(0)
    expect(m.shareLink.mock.calls[0]?.[0]).toEqual({
      title: 'Club - AniParty',
      url: `${location.origin}/party/XYZ`,
    })
    expect(m.shareLink.mock.calls[0]?.[1]).toEqual({
      clipboard: navigator.clipboard,
    })
    expect(q('[data-ticket-text]')?.textContent).toBe('Copied')
    await vi.advanceTimersByTimeAsync(2000)
    expect(q('[data-ticket-text]')?.textContent).toBe('Copy link')
  })

  it('says when the copy failed', async () => {
    mount()
    initRoomTicket()
    m.shareLink.mockResolvedValue('failed')
    q('[data-ticket-copy]')?.click()
    await vi.advanceTimersByTimeAsync(0)
    expect(q('[data-ticket-text]')?.textContent).toBe('Not copied')
  })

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

// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  shareLink: vi.fn(),
  toastInvite: vi.fn(),
  toastCode: vi.fn(),
  subscribe: vi.fn(),
  stop: vi.fn(),
}))
vi.mock('@components/share-button/helpers', () => ({ shareLink: m.shareLink }))
vi.mock('@party/utils/toast-invite', () => ({
  toastInvite: m.toastInvite,
  toastCode: m.toastCode,
}))
vi.mock('@party/session/store', () => ({
  partySessionStore: { subscribe: m.subscribe },
}))

import { initInvite } from '@party/components/invite-friends/script'

const writeText = vi.fn()
const card = `<div data-invite data-code="XYZ" data-name="Club">
  <span data-invite-count>2 in the room</span>
  <button data-invite-link>Copy link</button>
  <button data-invite-code>Copy code</button></div>`
const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]

beforeEach(() => {
  vi.resetAllMocks()
  m.subscribe.mockReturnValue(m.stop)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  document.body.innerHTML = card + card
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('initInvite', () => {
  it('does nothing without a card', () => {
    document.body.innerHTML = ''
    expect(initInvite()).toBeUndefined()
  })

  it('copies the link of the room from any of its cards', async () => {
    m.shareLink.mockResolvedValue('copied')
    initInvite()
    all('[data-invite-link]')[1]?.click()
    await vi.waitFor(() => expect(m.toastInvite).toHaveBeenCalledWith('copied'))
    expect(m.shareLink).toHaveBeenCalledWith(
      { title: 'Club - AniParty', url: `${location.origin}/party/XYZ` },
      { clipboard: navigator.clipboard }
    )
  })

  it.each([
    [true, () => writeText.mockResolvedValue(undefined)],
    [false, () => writeText.mockRejectedValue(new Error('denied'))],
  ])('copies the code and says whether it did: %s', async (done, arrange) => {
    arrange()
    initInvite()
    all('[data-invite-code]')[0]?.click()
    await vi.waitFor(() => expect(m.toastCode).toHaveBeenCalledWith(done))
    expect(writeText).toHaveBeenCalledWith('XYZ')
  })

  it('counts who is in the room while it changes', () => {
    initInvite()
    const listener = m.subscribe.mock.calls[0]?.[0]
    listener({ members: [{}, {}, {}] })
    expect(all('[data-invite-count]').map((el) => el.textContent)).toEqual([
      '3 in the room',
      '3 in the room',
    ])
    listener({ members: [] })
    expect(all('[data-invite-count]')[0]?.textContent).toBe('3 in the room')
  })

  it('keeps the art of the sheet on what plays', () => {
    document.body.innerHTML = `${card}<div data-invite-art hidden><figure><img alt="" data-picture srcset="/media/anime/2/poster?w=480 480w"></figure></div>`
    initInvite()
    const listener = m.subscribe.mock.calls[0]?.[0]
    const art = all('[data-invite-art]')[0]
    listener({
      members: [{}],
      items: { a: { artworkUrl: '/media/anime/1/poster' } },
      playback: { uid: 'a' },
    })
    expect(art?.hidden).toBe(false)
    expect(art?.querySelector('img')?.getAttribute('src')).toContain('w=480')
    expect(art?.querySelector('img')?.hasAttribute('srcset')).toBe(false)
    listener({ members: [{}], items: {}, playback: null })
    expect(art?.hidden).toBe(true)
  })

  it('lets go on cleanup', () => {
    const cleanup = initInvite()
    cleanup?.()
    all('[data-invite-link]')[0]?.click()
    all('[data-invite-code]')[0]?.click()
    expect(m.shareLink).not.toHaveBeenCalled()
    expect(writeText).not.toHaveBeenCalled()
    expect(m.stop).toHaveBeenCalled()
  })
})

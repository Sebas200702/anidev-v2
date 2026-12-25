// @vitest-environment happy-dom
/**
 * The toaster drawn on the page (S1, S3).
 *
 * @module shared/__tests__/components/toaster/toaster-dom
 */
import { dismissToast, toast } from '@components/toaster'
import { mountToaster } from '@components/toaster/script'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { shellMarkup, stubTopLayer } from './support'

const find = <T extends Element = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)
const rows = () => [
  ...document.querySelectorAll<HTMLElement>('[data-toast-id]'),
]
const list = () => find('[data-toaster-list]') as HTMLElement
const fire = (target: Element, type: string) =>
  target.dispatchEvent(new Event(type, { bubbles: type.startsWith('focus') }))
const ids: string[] = []
const show = (input: Parameters<typeof toast>[0]) => {
  const id = toast(input)
  ids.push(id)
  return id
}

beforeAll(() => stubTopLayer())
beforeEach(() => {
  vi.useFakeTimers()
  document.body.innerHTML = shellMarkup
  mountToaster()
})
afterEach(() => {
  for (const id of ids.splice(0)) dismissToast(id)
  vi.useRealTimers()
})

describe('rendering', () => {
  it('shows title, detail and action as text, and opens the popover', () => {
    show({
      kind: 'removed',
      title: '<b>Harbor</b>',
      detail: 'Kept',
      action: { label: 'Undo', run: vi.fn() },
    })
    const [row] = rows()
    expect(row?.textContent).toContain('<b>Harbor</b>')
    expect(row?.querySelector('b')).toBeNull()
    expect(row?.textContent).toContain('Kept')
    expect(row?.querySelector('[data-toast-action]')?.textContent).toBe('Undo')
    expect(row?.querySelector('[data-toast-close]')).not.toBeNull()
    expect(row?.querySelector('[data-toast-countdown]')).not.toBeNull()
    expect(list().hasAttribute('data-open')).toBe(true)
  })

  it('uses the artwork, else the icon of the kind', () => {
    show({ kind: 'success', title: 'a', image: '/a.webp' })
    show({ kind: 'error', title: 'b' })
    show({ kind: 'info', title: 'c', icon: 'link' })
    const [art, error, link] = rows()
    expect(art?.querySelector('img')?.getAttribute('src')).toBe('/a.webp')
    expect(error?.querySelector('[data-icon="alert"]')).not.toBeNull()
    expect(link?.querySelector('[data-icon="link"]')).not.toBeNull()
    expect(art?.querySelector('[data-toast-countdown]')).toBeNull()
  })

  it('hides the popover when the last toast leaves', () => {
    const id = show({ kind: 'info', title: 'a' })
    dismissToast(id)
    expect(list().hasAttribute('data-open')).toBe(false)
  })

  it('shows a toast made before the script mounted', () => {
    document.body.innerHTML = shellMarkup
    show({ kind: 'info', title: 'early' })
    expect(rows()[0]?.textContent).toContain('early')
  })

  it('announces politely, and errors assertively, without taking focus', () => {
    show({ kind: 'success', title: 'Saved', detail: 'Now' })
    show({ kind: 'error', title: 'Broke' })
    expect(find('[data-toaster-polite]')?.textContent).toBe('Saved. Now')
    expect(find('[data-toaster-assertive]')?.textContent).toBe('Broke')
    expect(document.activeElement).toBe(document.body)
  })
})

describe('interaction', () => {
  it('closes from the close button', () => {
    show({ kind: 'error', title: 'a' })
    find<HTMLButtonElement>('[data-toast-close]')?.click()
    expect(rows()).toHaveLength(0)
  })

  it('runs the action once and closes', () => {
    const run = vi.fn()
    show({ kind: 'removed', title: 'a', action: { label: 'Undo', run } })
    const button = find<HTMLButtonElement>('[data-toast-action]')
    button?.click()
    button?.click()
    expect(run).toHaveBeenCalledTimes(1)
    expect(rows()).toHaveLength(0)
  })

  it.each([
    ['pointerenter', 'pointerleave'],
    ['focusin', 'focusout'],
  ])('pauses on %s and resumes on %s', (start, end) => {
    show({ kind: 'success', title: 'a' })
    fire(list(), start)
    vi.advanceTimersByTime(20_000)
    expect(rows()).toHaveLength(1)
    expect(list().hasAttribute('data-paused')).toBe(true)
    fire(list(), end)
    vi.advanceTimersByTime(4000)
    expect(rows()).toHaveLength(0)
  })
})

describe('top layer', () => {
  it('re-shows after a fullscreen change and after a page swap', () => {
    show({ kind: 'error', title: 'a' })
    const popover = list()
    const calls = () => vi.mocked(popover.showPopover).mock.calls.length
    const before = calls()
    document.dispatchEvent(new Event('fullscreenchange'))
    document.dispatchEvent(new Event('astro:after-swap'))
    expect(calls()).toBe(before + 2)
  })

  // Chromium makes everything outside the fullscreen element inert.
  it('moves into the fullscreen element, keeping its events there', () => {
    document.body.insertAdjacentHTML('beforeend', '<div id="player"></div>')
    const player = find('#player') as HTMLElement
    const clicks = vi.fn()
    player.addEventListener('click', clicks)
    const setFullscreen = (element: Element | null) => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: element,
      })
      document.dispatchEvent(new Event('fullscreenchange'))
    }
    show({ kind: 'error', title: 'a' })
    setFullscreen(player)
    expect(player.contains(list())).toBe(true)
    rows()[0]?.click()
    expect(clicks).not.toHaveBeenCalled()
    setFullscreen(null)
    expect(find('[data-toaster]')?.contains(list())).toBe(true)
  })

  it('moves into an opened modal dialog and back out', async () => {
    document.body.insertAdjacentHTML('beforeend', '<dialog id="m"></dialog>')
    const dialog = find<HTMLDialogElement>('#m') as HTMLDialogElement
    show({ kind: 'error', title: 'a' })
    dialog.showModal()
    await vi.advanceTimersByTimeAsync(20)
    expect(dialog.contains(list())).toBe(true)
    dialog.close()
    await vi.advanceTimersByTimeAsync(20)
    expect(find('[data-toaster]')?.contains(list())).toBe(true)
  })

  it('sits above the confirmation it would otherwise cover', async () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<dialog id="c" data-confirm-dialog></dialog>'
    )
    const dialog = find<HTMLDialogElement>('#c') as HTMLDialogElement
    const sheet = { left: 0, top: 500, right: 1024, bottom: 768 }
    dialog.getBoundingClientRect = () => sheet as DOMRect
    show({ kind: 'error', title: 'a' })
    dialog.showModal()
    await vi.advanceTimersByTimeAsync(20)
    expect(list().style.bottom).toBe('276px')
    dialog.close()
    await vi.advanceTimersByTimeAsync(20)
    expect(list().style.bottom).toBe('')
  })

  it('comes back when the dialog holding it leaves the page', async () => {
    document.body.insertAdjacentHTML('beforeend', '<dialog id="m"></dialog>')
    const dialog = find<HTMLDialogElement>('#m') as HTMLDialogElement
    show({ kind: 'error', title: 'a' })
    dialog.showModal()
    await vi.advanceTimersByTimeAsync(20)
    dialog.remove()
    await vi.advanceTimersByTimeAsync(20)
    expect(find('[data-toaster]')?.contains(list())).toBe(true)
  })
})

describe('removing the card that has the focus', () => {
  /**
   * Chromium fires `focusout` from inside `remove()` and throws when a handler
   * has already taken the node out. happy-dom does neither.
   */
  const removeLikeChromium = (card: HTMLElement) => {
    const remove = card.remove.bind(card)
    let isRemoving = false
    card.remove = () => {
      if (!isRemoving) {
        isRemoving = true
        fire(card, 'focusout')
        if (!card.isConnected) throw new DOMException('no longer a child')
      }
      remove()
    }
  }

  it('still runs its action while other toasts stay', () => {
    const run = vi.fn()
    show({ kind: 'info', title: 'other' })
    show({ kind: 'removed', title: 'mine', action: { label: 'Undo', run } })
    const card = rows()[1] as HTMLElement
    const undo = card.querySelector('button[data-toast-action]') as HTMLElement
    removeLikeChromium(card)
    fire(undo, 'focusin')
    undo.click()
    expect(run).toHaveBeenCalledOnce()
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringContaining('other'),
    ])
  })
})

describe('in fullscreen', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'fullscreenElement')
  })

  it('sits above the control bar, not on its buttons', () => {
    const player = document.createElement('div')
    player.innerHTML = '<div data-fullscreen-bar></div>'
    document.body.append(player)
    const bar = player.firstElementChild as HTMLElement
    const top = window.innerHeight - 120
    bar.getBoundingClientRect = () =>
      new DOMRect(0, top, window.innerWidth, 120)
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => player,
    })
    show({ kind: 'info', title: 'a' })
    expect(list().style.bottom).toBe('128px')
  })
})

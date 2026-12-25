// @vitest-environment happy-dom
/**
 * Where the focus goes when the toast holding it leaves (S1).
 *
 * @module shared/__tests__/components/toaster/toaster-focus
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

const ids: string[] = []
const show = (title: string, run = vi.fn()) => {
  const id = toast({
    kind: 'removed',
    title,
    action: { label: 'Undo', run },
  })
  ids.push(id)
  return id
}
const actions = () => [
  ...document.querySelectorAll<HTMLButtonElement>('[data-toast-action]'),
]
const get = (selector: string) =>
  document.querySelector(selector) as HTMLElement

beforeAll(() => stubTopLayer())
beforeEach(() => {
  vi.useFakeTimers()
  document.body.innerHTML = `<button id="page">Page</button>
    <button id="other">Other</button>${shellMarkup}`
  mountToaster()
  get('#page').focus()
})
afterEach(() => {
  for (const id of ids.splice(0)) dismissToast(id)
  vi.useRealTimers()
})

describe('focus when a toast leaves', () => {
  it('goes to the next toast', () => {
    show('a')
    show('b')
    const [first, second] = actions()
    first?.focus()
    first?.click()
    expect(document.activeElement).toBe(second)
  })

  it('returns to where it was before the toaster', () => {
    const id = show('a')
    actions()[0]?.focus()
    dismissToast(id)
    expect(document.activeElement).toBe(get('#page'))
  })

  it('leaves it when what had it is hidden or gone', () => {
    const id = show('a')
    actions()[0]?.focus()
    get('#page').hidden = true
    dismissToast(id)
    expect(document.activeElement).not.toBe(get('#page'))
  })

  it('lets the action move it elsewhere', () => {
    show(
      'a',
      vi.fn(() => get('#other').focus())
    )
    actions()[0]?.focus()
    actions()[0]?.click()
    expect(document.activeElement).toBe(get('#other'))
  })

  it('never takes it from outside the toaster', () => {
    const id = show('a')
    show('b')
    dismissToast(id)
    expect(document.activeElement).toBe(get('#page'))
  })
})

// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'
import { confirmPress } from '@settings/utils/confirm-button'
import { removeStored } from '@settings/utils/stored-keys'

const makeButton = (inner = 'Clear') => {
  document.body.innerHTML = `<button>${inner}</button>`
  return document.querySelector('button') as HTMLButtonElement
}

beforeEach(() => {
  installEnumerableStorage()
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('confirmPress', () => {
  it('asks on the first press and confirms on the second', () => {
    const button = makeButton()
    expect(confirmPress(button)).toBe(false)
    expect(button.textContent).toBe('Press again')
    expect(confirmPress(button)).toBe(true)
    expect(button.textContent).toBe('Clear')
    expect(button.dataset.original).toBeUndefined()
  })

  it('goes back to the label when nobody confirms', () => {
    const button = makeButton()
    confirmPress(button)
    vi.advanceTimersByTime(4000)
    expect(button.textContent).toBe('Clear')
    expect(confirmPress(button)).toBe(false)
  })

  it('keeps a confirmed label when the timer fires later', () => {
    const button = makeButton()
    confirmPress(button)
    confirmPress(button)
    vi.advanceTimersByTime(4000)
    expect(button.textContent).toBe('Clear')
  })

  it('changes only the [data-label] child when there is one', () => {
    const button = makeButton('<i>x</i><span data-label>Go</span>')
    confirmPress(button)
    expect(button.querySelector('[data-label]')?.textContent).toBe(
      'Press again'
    )
    expect(button.querySelector('i')?.textContent).toBe('x')
  })
})

describe('removeStored', () => {
  it('removes only the matching keys', () => {
    localStorage.setItem('a:1', '1')
    localStorage.setItem('a:2', '2')
    localStorage.setItem('b:1', '3')
    removeStored((key) => key.startsWith('a:'))
    expect(localStorage.getItem('a:1')).toBeNull()
    expect(localStorage.getItem('a:2')).toBeNull()
    expect(localStorage.getItem('b:1')).toBe('3')
  })
})

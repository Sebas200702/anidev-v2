// @vitest-environment happy-dom
/**
 * Unit tests for the "Add to" menu closing rules.
 *
 * @module shared/__tests__/components/add-to-menu-script
 */
import { initAddToMenus } from '@components/add-to-menu/script'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

let dispose = () => {}

const menu = () => document.querySelector('details') as HTMLDetailsElement

beforeEach(() => {
  document.body.innerHTML = `
    <details data-add-to-menu open>
      <summary>Add to</summary>
      <button id="queue" data-queue-add="anime">Queue</button>
      <select id="status"><option>Watching</option></select>
    </details>
    <p id="outside">x</p>`
  dispose = initAddToMenus()
})

afterEach(() => dispose())

describe('initAddToMenus', () => {
  it('closes on a press outside and on Escape', () => {
    document.getElementById('outside')?.click()
    expect(menu().open).toBe(false)
    menu().open = true
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(menu().open).toBe(false)
  })

  it('closes after the queue pick but stays open inside the list form', () => {
    document.getElementById('status')?.click()
    expect(menu().open).toBe(true)
    document.getElementById('queue')?.click()
    expect(menu().open).toBe(false)
  })
})

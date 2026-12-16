// @vitest-environment happy-dom
/**
 * A constrained TicketMenu clamps its height instead of overflowing, and
 * opening it never scrolls the page.
 *
 * @module domains/player/__tests__/components/ticket-menu-constrained
 */
import { TicketMenu } from '@player/components/TicketMenu'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(400)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const isTrigger = this.classList.contains('relative')
      return (
        isTrigger
          ? { top: 150, bottom: 186, left: 20, right: 100 }
          : { top: 0, bottom: 0, left: 0, right: 0 }
      ) as DOMRect
    }
  )
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(600)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})

const open = () => {
  act(() => {
    root.render(
      <TicketMenu icon={null} label="Lang" value="Sub" menuLabel="Language">
        <button type="button" role="menuitem">
          One
        </button>
      </TicketMenu>
    )
  })
  act(() => host.querySelector('button')?.click())
  return host.querySelector<HTMLElement>('[role="menu"]')
}

describe('TicketMenu when space is short', () => {
  it('clamps max-height and scrolls inside the menu', () => {
    const menu = open()
    expect(menu?.style.maxHeight).toBe('206px')
    expect(menu?.className).toContain('overflow-y-auto')
  })

  it('focuses the first row without scrolling the page', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    open()
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  })
})

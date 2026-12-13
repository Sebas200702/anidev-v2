// @vitest-environment happy-dom
/**
 * Trailer bar ticket dropdown menu.
 *
 * @module domains/player/__tests__/components/trailer-menus
 */
import { TrailerMenu } from '@player/components/TrailerDockBar/TrailerMenu'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { click, mount } from '../helpers/mount'

const items = [
  { id: 'a', label: 'Alpha', isChecked: true, hint: 'HD' },
  { id: 'b', label: 'Beta', isChecked: false },
]

const menuOf = (host: HTMLElement) => host.querySelector('[role="menu"]')
const trigger = (host: HTMLElement) =>
  host.querySelector('button[aria-haspopup="menu"]') as HTMLButtonElement

describe('TrailerMenu', () => {
  const renderMenu = (extra: Record<string, unknown> = {}) => {
    const onSelect = vi.fn()
    const view = mount(
      <TrailerMenu title="Speed" items={items} onSelect={onSelect} {...extra}>
        1x
      </TrailerMenu>
    )
    return { ...view, onSelect }
  }

  it('opens on click, listing the items with the checked one marked', () => {
    const { host } = renderMenu({ valueLabel: '1x', footnote: 'Note' })
    expect(menuOf(host)).toBeNull()
    expect(trigger(host).getAttribute('aria-label')).toBe('Speed 1x')
    click(trigger(host))
    const radios = host.querySelectorAll('[role="menuitemradio"]')
    expect([...radios].map((r) => r.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
    ])
    expect(host.textContent).toContain('HD')
    expect(host.textContent).toContain('Note')
  })

  it('selects an item and closes', () => {
    const { host, onSelect } = renderMenu()
    click(trigger(host))
    click(host.querySelectorAll('[role="menuitemradio"]')[1])
    expect(onSelect).toHaveBeenCalledWith('b')
    expect(menuOf(host)).toBeNull()
  })

  it('closes on Escape and on a press outside', () => {
    const { host } = renderMenu()
    click(trigger(host))
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(menuOf(host)).toBeNull()

    click(trigger(host))
    act(() => {
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    })
    expect(menuOf(host)).toBeNull()
  })

  it('stays open for a press inside and for other keys', () => {
    const { host } = renderMenu()
    click(trigger(host))
    act(() => {
      menuOf(host)?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    })
    expect(menuOf(host)).not.toBeNull()
  })

  it('does not open while disabled and shows the reason', () => {
    const { host } = renderMenu({ disabledReason: 'Unavailable' })
    click(trigger(host))
    expect(menuOf(host)).toBeNull()
    expect(trigger(host).title).toBe('Unavailable')
    expect(host.querySelector('svg')).toBeNull()
  })
})

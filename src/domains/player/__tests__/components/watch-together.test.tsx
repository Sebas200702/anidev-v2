// @vitest-environment happy-dom
/**
 * Unit: the watch-together card of the player bars.
 *
 * @module domains/player/__tests__/components/watch-together
 */
import { WatchTogether } from '@player/components/WatchTogether'
import { NO_ROOM, roomSessionStore } from '@player/services/room-session/store'
import type { PlayerRoom } from '@player/services/room-session'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

let root: Root
let host: HTMLElement

beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  roomSessionStore.setState(NO_ROOM)
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  act(() => root.render(<WatchTogether title="Bring people to 04:10" />))
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

const button = () => host.querySelector('button')

describe('WatchTogether', () => {
  it('says where people land and links to the create dialog', () => {
    act(() => button()?.click())
    const card = host.querySelector('[role="dialog"]')
    expect(card?.textContent).toContain('Bring people to 04:10')
    expect(card?.querySelector('a')?.getAttribute('href')).toBe('/party#create')
  })

  it('closes on Escape and gives the focus back', () => {
    act(() => button()?.click())
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(host.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(button())
  })

  it('is not there while a room drives the player', () => {
    act(() => {
      roomSessionStore.setState({ room: { href: '/party/A' } as PlayerRoom })
    })
    expect(button()).toBeNull()
  })
})

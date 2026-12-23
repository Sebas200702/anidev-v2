// @vitest-environment happy-dom
/**
 * Unit: the band that leads back to the room from any player.
 *
 * @module domains/player/__tests__/components/room-strip
 */
import { RoomStrip } from '@player/components/RoomStrip'
import {
  NO_ROOM,
  type PlayerRoom,
  roomSessionStore,
} from '@player/services/room-state'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

let root: Root
let host: HTMLElement

const render = (isDocked: boolean) =>
  act(() => root.render(<RoomStrip isDocked={isDocked} />))

const link = () => host.querySelector('a')

beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  history.replaceState(null, '', '/anime/20/episode/1')
  roomSessionStore.setState({
    ...NO_ROOM,
    room: { href: '/party/ABCD2345' } as PlayerRoom,
    name: 'Friday club',
  })
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  roomSessionStore.setState(NO_ROOM)
})

describe('RoomStrip', () => {
  it('leads to the room from the big player of another page', () => {
    render(true)
    expect(link()?.getAttribute('href')).toBe('/party/ABCD2345')
    expect(link()?.textContent).toContain('Friday club')
    expect(link()?.textContent).toContain('Open the room')
  })

  it('is not there on the page of the room itself', () => {
    history.replaceState(null, '', '/party/ABCD2345')
    render(true)
    expect(link()).toBeNull()
  })

  it('says how many people wait for an answer', () => {
    render(true)
    act(() => roomSessionStore.setState({ waiting: 2 }))
    expect(link()?.textContent).toContain('2 waiting for you')
  })

  it('is not there without a room', () => {
    roomSessionStore.setState(NO_ROOM)
    render(true)
    expect(link()).toBeNull()
  })
})

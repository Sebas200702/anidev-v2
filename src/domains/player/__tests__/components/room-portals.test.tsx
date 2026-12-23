// @vitest-environment happy-dom
import { RoomPortals } from '@player/components/MediaShell/RoomPortals'
import {
  NO_ROOM,
  type PlayerRoom,
  roomSessionStore,
} from '@player/services/room-state'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
vi.mock('@player/components/RoomStrip', () => ({
  RoomStrip: ({ isDocked }: { isDocked: boolean }) => (
    <i data-strip={String(isDocked)} />
  ),
}))

let root: Root
let host: HTMLElement
let bar: HTMLElement
let overlay: HTMLElement

const Overlay = () => <i data-room-overlay />

const setRoom = (room: Partial<PlayerRoom> | null) =>
  roomSessionStore.setState({
    ...NO_ROOM,
    room: room ? ({ href: '/party/X', ...room } as PlayerRoom) : null,
  })

type Props = Parameters<typeof RoomPortals>[0]
const render = (change: Partial<Props> = {}) =>
  act(async () =>
    root.render(
      <RoomPortals
        dock={{ bar, item: {} as never, isRoom: false } as never}
        isDocked={false}
        isFullscreen={false}
        hasMounted
        overlay={overlay}
        {...change}
      />
    )
  )

beforeEach(() => {
  ;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  bar = document.createElement('div')
  overlay = document.createElement('div')
  document.body.append(host, bar, overlay)
  root = createRoot(host)
  setRoom({ Overlay })
})
afterEach(async () => {
  await act(async () => root.unmount())
  for (const node of [host, bar, overlay]) node.remove()
  roomSessionStore.setState(NO_ROOM)
})

describe('RoomPortals', () => {
  it('renders nothing without a room or before mounting', async () => {
    setRoom(null)
    await render()
    expect(bar.innerHTML).toBe('')
    setRoom({ Overlay })
    await render({ hasMounted: false })
    expect(bar.innerHTML).toBe('')
    expect(overlay.innerHTML).toBe('')
  })

  it('puts the way back to the room in a bar of another page', async () => {
    await render()
    expect(bar.querySelector('[data-strip=true]')).not.toBeNull()
  })

  it.each([
    ['the page is the room', { dock: { bar: null, item: {}, isRoom: true } }],
    ['the player is docked', { isDocked: true }],
    ['there is no bar', { dock: { bar: null, item: {}, isRoom: false } }],
    ['there is no dock item', { dock: { bar: null, item: null } }],
  ])('has no strip when %s', async (_name, change) => {
    await render(change as never)
    expect(bar.innerHTML).toBe('')
  })

  it('shows what the room says over a fullscreen picture', async () => {
    await render({ isFullscreen: true })
    expect(overlay.querySelector('[data-room-overlay]')).not.toBeNull()
  })

  it('shows it too when docked on a page that is not the room', async () => {
    await render({ isDocked: true })
    expect(overlay.querySelector('[data-room-overlay]')).not.toBeNull()
  })

  it('stays quiet in the room page, without overlay or element', async () => {
    await render({
      isDocked: true,
      dock: { bar, item: {}, isRoom: true } as never,
    })
    expect(overlay.innerHTML).toBe('')
    setRoom({})
    await render({ isFullscreen: true })
    expect(overlay.innerHTML).toBe('')
    setRoom({ Overlay })
    await render({ isFullscreen: true, overlay: null as never })
    expect(overlay.innerHTML).toBe('')
  })
})

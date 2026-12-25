// @vitest-environment happy-dom
import { RoomQueue } from '@party/components/RoomQueue/RoomQueue'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { asHost, button, queue } from './room-queue-support'
import { render, setLiveRoom } from './room-test-support'

const act_ = vi.hoisted(() => vi.fn())
const { removeRoomItem, clearRoomQueue } = vi.hoisted(() => ({
  removeRoomItem: vi.fn(),
  clearRoomQueue: vi.fn(),
}))

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
vi.mock('@party/session/request', async (orig) => ({
  ...(await orig<object>()),
  act: act_,
}))
vi.mock('@party/session/room-removal', () => ({
  removeRoomItem,
  clearRoomQueue,
}))

beforeEach(() => {
  act_.mockReset()
  removeRoomItem.mockReset()
  clearRoomQueue.mockReset()
})

describe('RoomQueue editing', () => {
  it('lets the host clear the queue, take rows out and reorder by keyboard', () => {
    setLiveRoom({ ...queue, members: asHost })
    const host = render(<RoomQueue />)
    const clear = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Clear'
    )
    act(() => clear?.click())
    expect(clearRoomQueue).toHaveBeenCalledWith(clear)
    const cross = button(host, 'Remove Title c from queue')
    act(() => cross?.click())
    expect(removeRoomItem).toHaveBeenCalledWith('c', cross)
    const grip = button(host, 'Reorder Title c')
    act(() => {
      grip?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          altKey: true,
          bubbles: true,
        })
      )
    })
    expect(act_).toHaveBeenCalledWith('order', {
      type: 'move',
      payload: { uid: 'c', toIndex: 3 },
    })
    act(() => {
      button(host, 'Reorder Title d')?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          altKey: true,
          bubbles: true,
        })
      )
    })
    expect(act_).toHaveBeenCalledTimes(1) // the last row cannot go lower
  })
})

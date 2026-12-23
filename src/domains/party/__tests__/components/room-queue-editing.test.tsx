// @vitest-environment happy-dom
import { RoomQueue } from '@party/components/RoomQueue/RoomQueue'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { asHost, button, queue } from './room-queue-support'
import { render, setLiveRoom } from './room-test-support'

const act_ = vi.hoisted(() => vi.fn())
const takeOut = vi.hoisted(() => vi.fn())

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
vi.mock('@party/session/request', async (orig) => ({
  ...(await orig<object>()),
  act: act_,
}))
vi.mock('@party/session/actions', async (orig) => ({
  ...(await orig<object>()),
  takeOut,
}))

beforeEach(() => {
  act_.mockReset()
  takeOut.mockReset()
})

describe('RoomQueue editing', () => {
  it('lets the host clear the queue, take rows out and reorder by keyboard', () => {
    setLiveRoom({ ...queue, members: asHost })
    const host = render(<RoomQueue />)
    const clear = [...host.querySelectorAll('button')].find(
      (b) => b.textContent === 'Clear'
    )
    act(() => clear?.click())
    expect(act_).toHaveBeenCalledWith('remove', { type: 'clear' })
    act(() => button(host, 'Remove Title c from queue')?.click())
    expect(takeOut).toHaveBeenCalledWith('c')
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
    expect(act_).toHaveBeenCalledTimes(2) // clear + move; the last row cannot go lower
  })
})

// @vitest-environment happy-dom
import { StageRetry, StageState } from '@party/components/RoomStage/StageState'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  createItem,
  createMember,
  render,
  setLiveRoom,
  setRoom,
  textOf,
} from './room-test-support'

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
const resumeHere = vi.hoisted(() => vi.fn())
vi.mock('@party/session/player-bridge', async (orig) => ({
  ...(await orig<object>()),
  resumeHere,
}))

const playing = (status: 'playing' | 'loading' = 'playing') => ({
  uid: 'a',
  status,
  positionAt: { position: 1, wallClock: 1 },
  rate: 1,
})

describe('StageState', () => {
  it.each([
    ['host', 'This room is closed', 'The host closed it for everyone.'],
    ['empty', 'This room is closed', 'The last person left, so it closed.'],
    ['idle', 'This room is closed', 'Nobody was around for 5 minutes'],
    ['removed', 'You are out of the room', 'The host took you out'],
    ['left', 'You left the room', 'You can go back in any time.'],
  ] as const)('says why the room ended: %s', (ending, title, text) => {
    setLiveRoom({ ending })
    const host = render(<StageState />)
    expect(textOf(host)).toContain(title)
    expect(textOf(host)).toContain(text)
    expect(host.querySelector('a')?.getAttribute('href')).toBe('/party#rooms')
  })

  it('shows nothing while the room is playing normally', () => {
    setLiveRoom()
    expect(render(<StageState />).innerHTML).toBe('')
  })

  it('says it is getting the person back in while reconnecting', () => {
    setLiveRoom({ connection: 'reconnecting' })
    expect(textOf(render(<StageState />))).toContain('Getting you back in')
  })

  it('shows nothing while still entering', () => {
    setLiveRoom({ connection: 'connecting' })
    expect(render(<StageState />).innerHTML).toBe('')
  })

  it('invites to add something to an empty queue the person may add to', () => {
    setLiveRoom({
      items: {},
      order: [],
      playback: null,
      members: [createMember('me', { role: 'host' })],
    })
    const host = render(<StageState />)
    expect(textOf(host)).toContain('What are we playing?')
    expect(host.querySelector('[data-quick-search-open]')).not.toBeNull()
  })

  it('offers no add button to someone who may not add', () => {
    setLiveRoom({
      items: {},
      order: [],
      playback: null,
      members: [createMember('me', { overrides: { add: 'block' } })],
    })
    expect(render(<StageState />).querySelector('button')).toBeNull()
  })

  it('says the queue is done when it was played through', () => {
    setLiveRoom({ items: { a: createItem('a') }, order: ['a'], playback: null })
    expect(textOf(render(<StageState />))).toContain(
      'Nothing left in the queue'
    )
  })

  it('asks everyone to wait while the item loads', () => {
    setLiveRoom({ playback: playing('loading') })
    expect(textOf(render(<StageState />))).toContain('Waiting for everyone')
  })

  it('lets a stopped device play with the room again', () => {
    setLiveRoom({ isHeld: true })
    const host = render(<StageState />)
    expect(textOf(host)).toContain('The room is playing')
    act(() => host.querySelector('button')?.click())
    expect(resumeHere).toHaveBeenCalledOnce()
  })

  it('renders nothing when there is no room at all', () => {
    setRoom()
    expect(render(<StageState />).innerHTML).toBe('')
  })
})

describe('StageRetry', () => {
  it('retries when asked to', () => {
    const onRetry = vi.fn()
    const host = render(<StageRetry onRetry={onRetry} />)
    expect(textOf(host)).toContain('You could not get in')
    act(() => host.querySelector('button')?.click())
    expect(onRetry).toHaveBeenCalledOnce()
  })
})

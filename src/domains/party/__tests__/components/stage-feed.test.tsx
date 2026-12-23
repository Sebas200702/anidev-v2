// @vitest-environment happy-dom
import { StageFeed } from '@party/components/RoomStage/StageFeed'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMember, render, setLiveRoom, textOf } from './room-test-support'

const answerAsk = vi.hoisted(() => vi.fn())
const fullscreen = vi.hoisted(() => ({ value: false }))
const status = vi.hoisted(() => ({ value: 'playing' }))

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
vi.mock('@party/session/asks', async (orig) => ({
  ...(await orig<object>()),
  answerAsk,
}))
vi.mock('@player/components/MediaShell/use-fullscreen', () => ({
  useIsFullscreen: () => fullscreen.value,
}))
vi.mock('@player/stores/use-player-store', () => ({
  usePlaybackStatus: () => status.value,
}))

const message = {
  id: 'm1',
  userId: 'noa',
  name: 'Noa',
  avatar: null,
  text: 'hello there',
  sentAt: 1,
}

beforeEach(() => {
  answerAsk.mockReset()
  fullscreen.value = false
  status.value = 'playing'
})

const corner = (host: HTMLElement) => host.querySelector('[aria-live]')

describe('StageFeed', () => {
  it('shows a plain notice and a written message', () => {
    setLiveRoom({
      notices: [
        { id: 'n1', text: 'Noa added a song', actorId: 'noa' },
        { id: 'n2', text: 'hello there', actorId: 'noa', message },
      ],
    })
    const host = render(<StageFeed />)
    expect(textOf(host)).toContain('Noa added a song')
    expect(textOf(host)).toContain('hello there')
  })

  it('skips messages while the chat is in view, but not notices', () => {
    setLiveRoom({
      isChatOpen: true,
      notices: [
        { id: 'n1', text: 'Noa added a song', actorId: 'noa' },
        { id: 'n2', text: 'hello there', actorId: 'noa', message },
      ],
    })
    const host = render(<StageFeed />)
    expect(textOf(host)).toContain('Noa added a song')
    expect(textOf(host)).not.toContain('hello there')
  })

  it('still shows messages in fullscreen with the chat open', () => {
    fullscreen.value = true
    setLiveRoom({
      isChatOpen: true,
      notices: [{ id: 'n2', text: 'hello there', message }],
    })
    expect(textOf(render(<StageFeed />))).toContain('hello there')
  })

  it.each([
    ['fullscreen', () => (fullscreen.value = true)],
    ['loading', () => (status.value = 'loading')],
    ['error', () => (status.value = 'error')],
  ])('moves the corner down when the player uses it (%s)', (_, set) => {
    set()
    setLiveRoom()
    expect(corner(render(<StageFeed />))?.className).toContain('top-16')
  })

  it('keeps the corner at the top otherwise', () => {
    setLiveRoom()
    expect(corner(render(<StageFeed />))?.className).not.toMatch(/(^| )top-16/)
  })

  it('shows at most two asks and answers them', () => {
    setLiveRoom({
      members: [createMember('noa', { name: 'Noa' })],
      asks: [
        { id: 'a1', userId: 'noa', permissions: ['skip'], what: 'skip ahead' },
        { id: 'a2', userId: 'ghost', permissions: ['skip'], what: 'pause' },
        { id: 'a3', userId: 'noa', permissions: ['skip'], what: 'never shown' },
      ],
    })
    const host = render(<StageFeed />)
    expect(textOf(host)).toContain('Noa wants to skip ahead')
    expect(textOf(host)).toContain('Someone wants to pause')
    expect(textOf(host)).not.toContain('never shown')
    const buttons = [...host.querySelectorAll('button')]
    act(() => buttons[0].click())
    act(() => buttons[1].click())
    expect(answerAsk).toHaveBeenNthCalledWith(1, 'a1', true)
    expect(answerAsk).toHaveBeenNthCalledWith(2, 'a1', false)
  })

  it('renders the cards about oneself in its own corner', () => {
    setLiveRoom({ isNewHost: true })
    expect(textOf(render(<StageFeed />))).toContain("You're the host now")
  })
})

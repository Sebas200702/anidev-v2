// @vitest-environment happy-dom
import { RoomStage } from '@party/components/RoomStage/RoomStage'
import { partySessionStore } from '@party/session/store'
import { navigateTo } from '@player/components/MediaShell/browser'
import { mount } from '@player/__tests__/helpers/mount'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createItem,
  render,
  setLiveRoom,
  setRoom,
  textOf,
} from './room-test-support'

const joinParty = vi.hoisted(() => vi.fn())

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(),
}))
vi.mock('@party/session/runtime', async (orig) => ({
  ...(await orig<object>()),
  joinParty,
}))
vi.mock('@party/components/room-surfaces', () => ({}))
vi.mock('@party/components/RoomStage/StageFeed', () => ({
  StageFeed: () => <i data-feed />,
}))

const flush = () => act(async () => {})

beforeEach(() => {
  joinParty.mockReset()
  joinParty.mockResolvedValue({ isOk: true })
})

describe('RoomStage', () => {
  it('goes into the room with its code', async () => {
    setRoom()
    render(<RoomStage code="ABCDEFGH" />)
    await flush()
    expect(joinParty).toHaveBeenCalledWith('ABCDEFGH')
  })

  it('offers to try again when the room could not be entered, and retries', async () => {
    joinParty.mockResolvedValueOnce({ isOk: false })
    setRoom()
    const host = render(<RoomStage code="ABCDEFGH" />)
    await flush()
    expect(textOf(host)).toContain('You could not get in')
    await act(async () => {
      host.querySelector<HTMLButtonElement>('button')?.click()
    })
    expect(joinParty).toHaveBeenCalledTimes(2)
    expect(textOf(host)).not.toContain('You could not get in')
    expect(host.querySelector('[data-feed]')).not.toBeNull()
  })

  it('goes back to their room when they would rather stay in it', async () => {
    joinParty.mockResolvedValueOnce({ isOk: false, stayedIn: 'OLDROOM1' })
    setRoom()
    render(<RoomStage code="ABCDEFGH" />)
    await flush()
    expect(navigateTo).toHaveBeenCalledWith('/party/OLDROOM1')
  })

  it('forgets why the last room ended when it goes away', async () => {
    setRoom()
    const { unmount } = mount(<RoomStage code="ABCDEFGH" />)
    await flush()
    act(() => partySessionStore.setState({ ending: 'host' }))
    expect(partySessionStore.getState().ending).toBe('host')
    unmount()
    expect(partySessionStore.getState().ending).toBeNull()
  })

  it('tells the dock which kind of item plays', async () => {
    setLiveRoom({
      items: { a: createItem('a', { kind: 'manga', resourceId: 'manga:a' }) },
      order: ['a'],
    })
    const dock = document.createElement('div')
    dock.dataset.playerDock = ''
    document.body.append(dock)
    const { createRoot } = await import('react-dom/client')
    const root = createRoot(dock)
    await act(async () => root.render(<RoomStage code="ABCDEFGH" />))
    expect(dock.dataset.kind).toBe('manga')
    act(() => partySessionStore.setState({ playback: null }))
    expect(dock.dataset.kind).toBe('')
    await act(async () => root.unmount())
    dock.remove()
  })
})

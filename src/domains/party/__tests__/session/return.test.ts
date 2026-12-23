/**
 * @module domains/party/__tests__/session/return.test
 */
// @vitest-environment happy-dom
import { returnToRoom } from '@party/session/return'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  navigateTo: vi.fn(),
  forgetRoom: vi.fn(),
  readRememberedRoom: vi.fn(),
  takeOpenedPage: vi.fn(),
  openPage: vi.fn(),
  joinParty: vi.fn(),
}))

vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: m.navigateTo,
}))
vi.mock('@party/session/memory', () => ({
  forgetRoom: m.forgetRoom,
  readRememberedRoom: m.readRememberedRoom,
  takeOpenedPage: m.takeOpenedPage,
}))
vi.mock('@party/session/open-page', () => ({ openPage: m.openPage }))
vi.mock('@party/session/runtime', () => ({ joinParty: m.joinParty }))

beforeEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
  m.readRememberedRoom.mockReturnValue('ROOM1')
  m.takeOpenedPage.mockReturnValue(null)
  m.joinParty.mockResolvedValue({ isOk: true, status: 200 })
})

describe('returnToRoom', () => {
  it('does nothing without a remembered room', async () => {
    m.readRememberedRoom.mockReturnValue(null)
    await returnToRoom()
    expect(m.joinParty).not.toHaveBeenCalled()
    expect(m.takeOpenedPage).not.toHaveBeenCalled()
  })

  it('rejoins quietly when there was no opened page', async () => {
    await returnToRoom()
    expect(m.joinParty).toHaveBeenCalledWith('ROOM1')
    expect(m.openPage).not.toHaveBeenCalled()
    expect(m.navigateTo).not.toHaveBeenCalled()
  })

  it('puts on the page that was opened', async () => {
    m.takeOpenedPage.mockReturnValue('/anime/1')
    await returnToRoom()
    expect(m.openPage).toHaveBeenCalledWith('ROOM1', '/anime/1')
  })

  it('goes inside when the server drew the door of a stranger', async () => {
    document.body.innerHTML = '<div data-room-door></div>'
    await returnToRoom()
    expect(m.navigateTo).toHaveBeenCalledWith('/party/ROOM1')
  })

  it.each([401, 403, 404, 409])(
    'forgets the room and goes to the opened page after a %s',
    async (status) => {
      m.takeOpenedPage.mockReturnValue('/anime/1')
      m.joinParty.mockResolvedValue({ isOk: false, status })
      await returnToRoom()
      expect(m.forgetRoom).toHaveBeenCalled()
      expect(m.navigateTo).toHaveBeenCalledWith('/anime/1')
      expect(m.openPage).not.toHaveBeenCalled()
    }
  )

  it('forgets the room without navigating when no page was opened', async () => {
    m.joinParty.mockResolvedValue({ isOk: false, status: 404 })
    await returnToRoom()
    expect(m.forgetRoom).toHaveBeenCalled()
    expect(m.navigateTo).not.toHaveBeenCalled()
  })

  it('keeps the memory when it was only the network', async () => {
    m.takeOpenedPage.mockReturnValue('/anime/1')
    m.joinParty.mockResolvedValue({ isOk: false, status: 0 })
    await returnToRoom()
    expect(m.forgetRoom).not.toHaveBeenCalled()
    expect(m.navigateTo).not.toHaveBeenCalled()
  })
})

/**
 * @module domains/player/__tests__/commands/close-player.test
 */
import { closePlayer } from '@player/commands'
import { NO_ROOM, roomSessionStore } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import { createMiniPolicy } from '@player/utils/mini-policy'
import type { MediaItem, PlayerPrefs } from '@player/types'
import { afterEach, describe, expect, it, vi } from 'vitest'

const song = {
  uid: 'mine',
  kind: 'music',
  resourceId: 'music:1',
} as unknown as MediaItem
const own = () =>
  playerStore.setState(({ queue }) => ({
    queue: {
      ...queue,
      items: { mine: song },
      order: ['mine'],
      playOrder: ['mine'],
      cursor: 0,
    },
  }))

afterEach(() => roomSessionStore.setState(NO_ROOM))

describe('closePlayer', () => {
  it('leaves the room and keeps the queue they had, out of sight', () => {
    const leave = vi.fn(own)
    roomSessionStore.setState({
      room: { href: '/party/A', leave } as never,
    })
    closePlayer()
    expect(leave).toHaveBeenCalledOnce()
    const { queue, ui } = playerStore.getState()
    expect(queue.order).toEqual(['mine'])
    expect(ui).toMatchObject({ layerMode: 'hidden', dismissedUid: 'mine' })
  })

  it('empties the queue on one’s own', () => {
    own()
    closePlayer()
    expect(playerStore.getState().queue.order).toEqual([])
  })
})

describe('a dismissed player', () => {
  const show = (isResting: boolean) =>
    createMiniPolicy()({
      wanted: 'mini',
      shown: 'hidden',
      current: song,
      mini: { isEnabled: true, kinds: ['music'] } as PlayerPrefs['mini'],
      isFloating: false,
      isDismissed: true,
      isResting,
    }).layerMode

  it('stays away until it plays again', () => {
    expect(show(true)).toBe('hidden')
    expect(show(false)).toBe('mini')
  })
})

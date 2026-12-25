/**
 * "Asks me" about the queue: the following songs wait for the answer.
 *
 * @module domains/player/__tests__/commands/play-music-list-ask
 */
import { confirmAction } from '@components/confirm'
import {
  playMusicList,
  queueMusicFollowing,
} from '@player/commands/play-music-list'
import { DEFAULT_PREFS } from '@player/constants'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { openMusicPlayer } from '@player/utils/open-music-player'
import { queueOf } from '@player/__tests__/helpers/queue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

const song = (id: number) => ({
  audioUrl: `/media/music/${id}/audio`,
  title: `Song ${id}`,
})
const queued = () => {
  const { items, order } = playerStore.getState().queue
  return order.map((uid) => items[uid]?.resourceId ?? uid)
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  vi.clearAllMocks()
  playerStore.setState(createInitialState(), true)
  playerStore.setState({
    queue: queueOf('a'),
    prefs: {
      ...DEFAULT_PREFS,
      queue: { ...DEFAULT_PREFS.queue, onPlay: 'ask' },
    },
  })
})

describe.each([
  ['playMusicList', () => playMusicList([song(7), song(8)])],
  [
    // What a theme card of an anime does.
    'openMusicPlayer and its following songs',
    () => {
      openMusicPlayer(song(7), { navigate: vi.fn(), getPathname: () => '/' })
      queueMusicFollowing([song(8)])
    },
  ],
])('%s', (name, start) => {
  it('queues nothing when the question is cancelled', async () => {
    const before = queued()
    vi.mocked(confirmAction).mockResolvedValue(null)
    start()
    await settle()
    expect(queued()).toEqual(before)
  })

  if (name !== 'playMusicList') return
  it('queues the following songs after a yes', async () => {
    vi.mocked(confirmAction).mockResolvedValue('confirm')
    start()
    await settle()
    expect(queued()).toEqual(['music:7', 'music:8'])
  })
})

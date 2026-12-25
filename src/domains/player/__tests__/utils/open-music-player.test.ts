/**
 * Unit tests for the card-click flow: play the song, then open its page.
 *
 * @module domains/player/__tests__/utils/open-music-player
 */
import { confirmAction } from '@components/confirm'
import { previewSlot } from '@player/services/preview'
import { getCurrentUid } from '@player/services/queue'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { getItemRoute } from '@player/utils/item-route'
import { createMusicItem } from '@player/utils/music-item'
import {
  endDockHandoff,
  isDockHandoffPending,
} from '@player/utils/dock-handoff'
import { openMusicPlayer } from '@player/utils/open-music-player'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))

const state = () => playerStore.getState()
const current = () => state().queue.items[getCurrentUid(state().queue) ?? '']
const song = { audioUrl: '/media/music/7/audio', title: 'Yuusha' }
const navigate = vi.fn()
const at = (pathname: string) => ({ navigate, getPathname: () => pathname })

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
  vi.restoreAllMocks()
  navigate.mockClear()
  endDockHandoff()
})

describe('openMusicPlayer', () => {
  it('hands the song to its player page, with no mini-player in between', () => {
    openMusicPlayer(song, at('/anime/1/x/music'))
    expect(isDockHandoffPending()).toBe(true)
  })

  it('starts no handoff when already on the song page', () => {
    openMusicPlayer(song, at('/music/7/yuusha'))
    expect(isDockHandoffPending()).toBe(false)
  })

  it('plays the song now and navigates to its page', () => {
    expect(openMusicPlayer(song, at('/anime/1/x/music'))).toBe(true)
    expect(current()).toMatchObject({ kind: 'music', resourceId: 'music:7' })
    expect(navigate).toHaveBeenCalledWith('/music/7/yuusha')
  })

  it('ends a running preview without resuming the queue', () => {
    const dismiss = vi.spyOn(previewSlot, 'dismiss')
    openMusicPlayer(song, at('/'))
    expect(dismiss).toHaveBeenCalledTimes(1)
  })

  it('does not navigate when the user is already on the song page', () => {
    openMusicPlayer(song, at('/music/7/yuusha'))
    expect(current()?.resourceId).toBe('music:7')
    expect(navigate).not.toHaveBeenCalled()
  })

  it('keeps the current track and only navigates when it is the same song', () => {
    openMusicPlayer(song, at('/music/7/yuusha'))
    const uid = current()?.uid
    openMusicPlayer(song, at('/search'))
    expect(current()?.uid).toBe(uid)
    expect(navigate).toHaveBeenCalledWith('/music/7/yuusha')
  })

  it('rejects a URL that is not a track audio URL', () => {
    expect(openMusicPlayer({ audioUrl: 'x.mp3', title: 'x' }, at('/'))).toBe(
      false
    )
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe('music item page route', () => {
  it('points the mini-player expand button at /music/<id>', () => {
    const item = createMusicItem(song)
    expect(item && getItemRoute(item)).toBe('/music/7/yuusha')
  })
})

describe('with a queue and "Asks me"', () => {
  const ask = (answer: string | null) => {
    openMusicPlayer(song, at('/music/7/yuusha'))
    const { prefs } = state()
    playerStore.setState({
      prefs: { ...prefs, queue: { ...prefs.queue, onPlay: 'ask' } },
    })
    let reply: (value: string | null) => void = () => {}
    vi.mocked(confirmAction).mockReturnValue(
      new Promise((resolve) => (reply = resolve))
    )
    openMusicPlayer(
      { audioUrl: '/media/music/8/audio', title: 'Idol' },
      at('/')
    )
    return async () => {
      reply(answer)
      await new Promise((resolve) => setTimeout(resolve))
    }
  }

  it('stays on the page while asking, so the question is not lost', async () => {
    const answer = ask('keep')
    expect(navigate).not.toHaveBeenCalled()
    await answer()
    expect(navigate).toHaveBeenCalledWith('/music/8/idol')
  })

  it('goes nowhere when the question is dismissed', async () => {
    await ask(null)()
    expect(navigate).not.toHaveBeenCalled()
    expect(isDockHandoffPending()).toBe(false)
  })
})

import { playMusic } from '@player/commands'
import { previewSlot } from '@player/services/preview'
import { getCurrentUid } from '@player/services/queue'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = () => playerStore.getState()
const current = () => state().queue.items[getCurrentUid(state().queue) ?? '']
const song = { audioUrl: '/media/music/7/audio', title: 'Yuusha' }

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
  vi.restoreAllMocks()
})

describe('playMusic', () => {
  it('plays the track now as the current music item', () => {
    expect(playMusic(song)).toBe(true)
    expect(current()).toMatchObject({
      kind: 'music',
      title: 'Yuusha',
      payload: { musicId: 7 },
    })
  })

  it('ends a running preview first, without resuming the queue', () => {
    const dismiss = vi.spyOn(previewSlot, 'dismiss')
    const stop = vi.spyOn(previewSlot, 'stop')
    playMusic(song)
    expect(dismiss).toHaveBeenCalledTimes(1)
    expect(stop).not.toHaveBeenCalled()
  })

  it('enqueue stops the preview (resuming the main player), never dismisses', () => {
    const dismiss = vi.spyOn(previewSlot, 'dismiss')
    const stop = vi.spyOn(previewSlot, 'stop')
    playMusic(song, { isEnqueue: true })
    expect(stop).toHaveBeenCalledTimes(1)
    expect(dismiss).not.toHaveBeenCalled()
  })

  it('rejects a URL that is not a track audio URL', () => {
    expect(playMusic({ audioUrl: 'song.mp3', title: 'x' })).toBe(false)
    expect(current()).toBeUndefined()
  })
})

import { playTrailer } from '@player/commands'
import { getCurrentUid } from '@player/services/queue'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it } from 'vitest'

const state = () => playerStore.getState()
const current = () => state().queue.items[getCurrentUid(state().queue) ?? '']

beforeEach(() => playerStore.setState(createInitialState(), true))

describe('playTrailer', () => {
  it('plays a trailer of the catalog now', () => {
    expect(
      playTrailer({ youtubeId: 'tR8YH0G67Rk', title: 'Frieren · Tráiler' })
    ).toBe(true)
    expect(current()).toMatchObject({
      kind: 'trailer',
      payload: { youtubeId: 'tR8YH0G67Rk' },
    })
  })

  it('parses a pasted link and keeps its start time', () => {
    playTrailer({ link: 'https://youtu.be/tR8YH0G67Rk?t=15' })
    expect(current()).toMatchObject({
      title: 'Vídeo de YouTube',
      payload: { youtubeId: 'tR8YH0G67Rk', startSeconds: 15 },
    })
  })

  it('enqueues instead of replacing when asked', () => {
    playTrailer({ youtubeId: 'tR8YH0G67Rk', title: 'A' })
    playTrailer(
      { link: 'https://youtu.be/aB3xY9kLm2Q', title: 'B' },
      { isEnqueue: true }
    )
    expect(state().queue.playOrder).toHaveLength(2)
    expect(current()?.title).toBe('A')
  })

  it('refuses a link that is not a YouTube video', () => {
    expect(playTrailer({ link: 'https://example.com/x' })).toBe(false)
    expect(state().queue.playOrder).toHaveLength(0)
  })
})

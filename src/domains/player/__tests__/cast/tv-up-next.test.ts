import { upNext } from '@player/cast/tv-link/up-next'
import { DEFAULT_PREFS } from '@player/constants'
import { episodeItemFixture } from '@player/fixtures/episode'
import { musicItemFixture } from '@player/fixtures/music'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlayerPrefs } from '@player/types'
import { resetChain } from '@player/utils/episode-chain'
import { beforeEach, describe, expect, it } from 'vitest'

const play = (queue: Partial<PlayerPrefs['queue']> = {}) => {
  const items = {
    [episodeItemFixture.uid]: episodeItemFixture,
    [musicItemFixture.uid]: musicItemFixture,
  }
  const order = Object.keys(items)
  playerStore.setState((state) => ({
    prefs: {
      ...DEFAULT_PREFS,
      queue: { ...DEFAULT_PREFS.queue, ...queue },
    },
    queue: { ...state.queue, items, order, playOrder: order, cursor: 0 },
  }))
}

describe('what the TV offers next', () => {
  beforeEach(resetChain)

  it('is what is queued, right at the end, so the count is what is left', () => {
    play({ waitSeconds: 7 })

    expect(upNext()).not.toHaveProperty('wait')
    expect(upNext()?.title).toContain(musicItemFixture.title)
    expect(upNext()?.ask).toBeUndefined()
  })

  it('waits for OK with auto-play next off', () => {
    play({ autoNext: [] })

    expect(upNext()).toMatchObject({ ask: 'play' })
  })

  it('asks whether the viewer is still there', () => {
    play({ stillThereAfter: 1 })

    expect(upNext()).toMatchObject({ ask: 'still' })
  })
})

/**
 * @module domains/player/__tests__/utils/episode-chain
 */
import {
  enterEpisode,
  markAutoAdvance,
  resetChain,
  shouldAskStillThere,
} from '@player/utils/episode-chain'
import { beforeEach, describe, expect, it } from 'vitest'

describe('episode chain', () => {
  beforeEach(resetChain)

  it('counts an episode the viewer started as one', () =>
    expect(enterEpisode('a')).toBe(1))

  it('counts one more for each episode the player started', () => {
    enterEpisode('a')
    markAutoAdvance()
    expect(enterEpisode('b')).toBe(2)
    markAutoAdvance()
    expect(enterEpisode('c')).toBe(3)
  })

  it('starts over when the viewer starts one', () => {
    enterEpisode('a')
    markAutoAdvance()
    enterEpisode('b')
    expect(enterEpisode('c')).toBe(1)
  })

  it('counts one episode once, however often it mounts', () => {
    enterEpisode('a')
    markAutoAdvance()
    expect(enterEpisode('b')).toBe(2)
    expect(enterEpisode('b')).toBe(2)
  })

  it('starts over when the viewer says they are there', () => {
    enterEpisode('a')
    markAutoAdvance()
    enterEpisode('b')
    resetChain()
    markAutoAdvance()
    expect(enterEpisode('c')).toBe(1)
  })
})

describe('shouldAskStillThere', () => {
  it('asks once the chain reaches the chosen length', () => {
    expect(shouldAskStillThere(2, 3)).toBe(false)
    expect(shouldAskStillThere(3, 3)).toBe(true)
    expect(shouldAskStillThere(5, 5)).toBe(true)
  })
  it('never asks when it is never', () =>
    expect(shouldAskStillThere(50, 0)).toBe(false))
})

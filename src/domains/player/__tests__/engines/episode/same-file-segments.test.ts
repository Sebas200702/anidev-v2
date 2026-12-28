/**
 * Opening and ending known from another source of the same file.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { resetSession } from '@player/engines/episode/session'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  guessed,
  load,
  segment,
  setup,
  skips,
  source,
  theirs,
} from '@player/__tests__/support/moved-segments-rig'

beforeEach(() => resetSession())

describe('segments of the same file', () => {
  const nine = source('nineanime', { skipTimes: theirs })

  it('are used as they are, without reading a file', async () => {
    const made = setup({ playing: source('aniyan'), others: [nine] })
    await load(made, guessed)
    expect(skips()).toEqual([
      ['Opening', 27, 115],
      ['Ending', 1290, 1379],
    ])
    expect(made.fetchImpl).not.toHaveBeenCalled()
  })

  it('give way to the own ones', async () => {
    const playing = source('aniyan', {
      skipTimes: [segment('Opening', 100, 190)],
    })
    await load(setup({ playing, others: [nine] }))
    expect(skips()).toEqual([
      ['Opening', 100, 190],
      ['Ending', 1290, 1379],
    ])
  })

  it('serve a dub of the same language only', async () => {
    const playing = source('aniyan', { audioLanguage: 'en' })
    const spanish = { ...nine, audioLanguage: 'es' }
    await load(setup({ playing, others: [], dub: [playing, spanish] }))
    expect(skips()).toEqual([])
    resetSession()
    const english = { ...nine, audioLanguage: 'en' }
    await load(setup({ playing, others: [], dub: [playing, english] }))
    expect(skips()).toHaveLength(2)
  })
})

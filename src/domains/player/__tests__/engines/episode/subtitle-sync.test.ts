/**
 * A borrowed subtitle track is moved to the playing cut.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { resetSession } from '@player/engines/episode/session'
import {
  earlierBy,
  reference,
  rig,
  settle,
  show,
  tracks,
} from '@player/__tests__/support/subtitle-sync-rig'

beforeEach(() => resetSession())

describe('showSubtitles with a track of another cut', () => {
  it.each([16.4, -7.1])('moves a borrowed track by %s s', async (shift) => {
    const candidate = earlierBy(shift)
    const setup = rig(tracks, { 'sun.en': reference, 'bee.es': candidate })
    show(setup)
    await settle()
    setup.shown().load(candidate)
    expect(setup.shown().startTimes[20]).toBeCloseTo(candidate[20] + shift, 1)
    expect(setup.shown().track.cues?.[20]?.endTime).toBeCloseTo(
      candidate[20] + shift + 1,
      1
    )
    expect(setup.ctx.watchCues).toHaveBeenCalled()
  })

  it('moves each stretch of the episode by its own shift', async () => {
    const candidate = reference.map((at) => (at < 600 ? at - 0.9 : at + 7.1))
    const setup = rig(tracks, { 'sun.en': reference, 'bee.es': candidate })
    show(setup)
    await settle()
    setup.shown().load(candidate)
    const moved = setup.shown().startTimes
    expect(moved[10]).toBeCloseTo(reference[10], 1)
    expect(moved.at(-1)).toBeCloseTo(reference.at(-1) as number, 1)
  })

  it('moves a cue once, however often the track loads', async () => {
    const candidate = earlierBy(5)
    const setup = rig(tracks, { 'sun.en': reference, 'bee.es': candidate })
    show(setup)
    await settle()
    const element = setup.shown()
    element.load(candidate)
    element.dispatchEvent(new Event('load'))
    expect(element.startTimes[3]).toBeCloseTo(candidate[3] + 5, 1)
  })

  it('moves cues already loaded when the answer comes', async () => {
    const candidate = earlierBy(5)
    const setup = rig(tracks, { 'sun.en': reference, 'bee.es': candidate })
    show(setup)
    setup.shown().load(candidate)
    await settle()
    expect(setup.shown().startTimes[3]).toBeCloseTo(candidate[3] + 5, 1)
  })

  it('reads each file once per source for the session', async () => {
    const candidate = earlierBy(5)
    const setup = rig(tracks, { 'sun.en': reference, 'bee.es': candidate })
    show(setup)
    show(setup)
    await settle()
    show(setup)
    await settle()
    setup.shown().load(candidate)
    expect(setup.fetchImpl).toHaveBeenCalledTimes(2)
    expect(setup.shown().startTimes[3]).toBeCloseTo(candidate[3] + 5, 1)
  })
})

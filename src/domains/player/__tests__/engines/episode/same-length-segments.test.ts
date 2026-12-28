/**
 * A source with no reference track takes the segments of a file that lasts
 * the same, unmoved.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { loadChapters } from '@player/engines/episode/load-chapters'
import { resetSession } from '@player/engines/episode/session'
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  DURATION,
  guessed,
  load,
  segment,
  setup,
  skips,
  source,
  theirs,
  tracks,
} from '@player/__tests__/support/moved-segments-rig'
import {
  playlistsOf,
  settle,
} from '@player/__tests__/support/subtitle-sync-rig'

const unmoved = [
  ['Opening', 27, 115],
  ['Ending', 1290, 1379],
]
/** Hardsubbed, so no subtitle track is timed for it. */
const hardsub = source('animeav1', { format: 'mp4' })
const nine = source('nineanime', { skipTimes: theirs })
const lasting = (seconds: number) => playlistsOf('nineanime', seconds)

const make = (
  seconds: number,
  {
    playing = hardsub,
    others = [nine],
    dub = [] as EpisodePlaybackSource[],
    files = lasting(seconds) as Record<string, string>,
  } = {}
) => setup({ playing, others, dub, list: tracks, files })

const reads = ({ fetchImpl }: ReturnType<typeof make>) =>
  fetchImpl.mock.calls.map(([url]) => new URL(url, 'http://x').pathname)

beforeEach(() => resetSession())

describe('a source with no reference track', () => {
  it('takes both segments of a file of the same length, unmoved', async () => {
    const made = make(DURATION + 0.6)
    await load(made, guessed)
    expect(skips()).toEqual(unmoved)
    expect(reads(made).every((path) => path.startsWith('/hls/'))).toBe(true)
  })

  it('takes nothing from a file 1.5 s apart', async () => {
    await load(make(DURATION + 1.5), guessed)
    expect(skips()[0]).toEqual(['Opening', 60, 150])
  })

  it.each([
    ['an mp4 donor', [{ ...nine, format: 'mp4' }], lasting(DURATION)],
    ['a failed read', [nine], {}],
    ['another audio language', [{ ...nine, audioLanguage: 'en' }], {}],
  ])('takes nothing from %s', async (_name, others, files) => {
    await load(make(DURATION, { others, files }))
    expect(skips()).toEqual([])
  })

  it('stops at the first donor that covers the missing kinds', async () => {
    const other = source('hop', { skipTimes: theirs })
    const made = make(DURATION, { others: [nine, other] })
    await load(made)
    expect(skips()).toEqual(unmoved)
    expect(reads(made).some((path) => path.includes('/hop/'))).toBe(false)
  })

  it('reads no playlist when no donor has a missing kind', async () => {
    const playing = {
      ...hardsub,
      skipTimes: [segment('Opening', 100, 190)],
    }
    const others = [
      source('nineanime', { skipTimes: [theirs[0] as (typeof theirs)[0]] }),
    ]
    const made = make(DURATION, { playing, others })
    await load(made)
    expect(made.fetchImpl).not.toHaveBeenCalled()
  })

  it('is not this path with a reference track, whatever the length', async () => {
    const made = make(DURATION, { playing: source('sun') })
    await load(made, guessed)
    expect(skips()[0]).toEqual(['Opening', 60, 150])
  })

  it('serves a dub from a dub of the same language only', async () => {
    const playing = source('sun', { audioLanguage: 'en' })
    const donor = { ...nine, audioLanguage: 'en' }
    await load(make(DURATION, { playing, others: [], dub: [playing, donor] }))
    expect(skips()).toEqual(unmoved)
    resetSession()
    const made = make(DURATION, { playing, others: [donor], dub: [playing] })
    await load(made)
    expect(skips()).toEqual([])
    expect(made.fetchImpl).not.toHaveBeenCalled()
  })

  it('leaves a newer source alone when the answer is late', async () => {
    const made = make(DURATION)
    await loadChapters(made.ctx, DURATION, async () => [])
    made.ctx.playing = source('other')
    await settle()
    expect(skips()).toEqual([])
  })
})

/**
 * Segments found for a source outlive the files they were found with, for as
 * long as the episode and the evidence do.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { fileOf } from '@player/engines/episode/cue-files'
import { resetSession } from '@player/engines/episode/session'
import { forgetAgainst } from '@player/engines/episode/subtitle-verdicts'
import type { PlaybackData } from '@player/engines/episode/types'
import {
  load,
  moved,
  segment,
  setup,
  skips,
  source,
  theirs,
} from '@player/__tests__/support/moved-segments-rig'

type Made = ReturnType<typeof setup>

/** The list shrinks to the playing source, and it opens again. */
const reopen = async (made: Made, playing = source('sun')) => {
  const data = made.ctx.data as PlaybackData
  made.ctx.data = {
    ...data,
    subtitles: [],
    sources: { sub: [playing], dub: [] },
  }
  made.ctx.playing = playing
  resetSession()
  await load(made)
}

beforeEach(() => resetSession())

describe('segments found for a source', () => {
  it('are there when it opens again with no donor left', async () => {
    const made = setup()
    await load(made)

    await reopen(made)

    expect(skips()).toEqual(moved)
  })

  it('keeps those of a source of the same file', async () => {
    const twin = source('justanime', { skipTimes: theirs })
    const made = setup({ playing: source('nineanime'), others: [twin] })
    await load(made)

    await reopen(made, source('nineanime'))

    expect(skips()).toHaveLength(2)
  })

  it('are not inherited by the next episode', async () => {
    const made = setup()
    await load(made)
    made.ctx.controller = new AbortController()

    await reopen(made)

    expect(skips()).toEqual([])
  })

  it.each(['sun.es', 'bee.en'])(
    'go once %s, used to align them, is proved wrong',
    async (name) => {
      const made = setup()
      await load(made)
      forgetAgainst(made.ctx, fileOf({ url: `/vtt/${name}` }))

      await reopen(made)

      expect(skips()).toEqual([])
    }
  )

  it('give way to the segments of the source itself', async () => {
    const made = setup()
    await load(made)

    await reopen(
      made,
      source('sun', { skipTimes: [segment('Opening', 5, 95)] })
    )

    expect(skips()).toEqual([['Opening', 5, 95], moved[1]])
  })
})

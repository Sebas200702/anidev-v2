/**
 * Opening and ending moved from another cut by the subtitle cue times.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { loadChapters } from '@player/engines/episode/load-chapters'
import { resetSession } from '@player/engines/episode/session'
import { beforeEach, describe, expect, it } from 'vitest'
import { cueStarts } from '@player/__tests__/support/cue-lists'
import {
  DURATION,
  guessed,
  load,
  moved,
  segment,
  setup,
  skips,
  source,
  texts,
  theirs,
} from '@player/__tests__/support/moved-segments-rig'
import {
  playlistsOf,
  settle,
} from '@player/__tests__/support/subtitle-sync-rig'

beforeEach(() => resetSession())

describe('segments moved from another cut', () => {
  it('moves each end by the shift of its own stretch', async () => {
    await load(setup(), guessed)
    expect(skips()).toEqual(moved)
  })

  it('takes a track of a file of the same length when the donor has none', async () => {
    const made = setup({
      others: [source('nineanime', { skipTimes: theirs }), source('bee')],
      files: {
        ...texts,
        ...playlistsOf('nineanime', 1420),
        ...playlistsOf('bee', 1420.4),
      },
    })
    await load(made)
    expect(skips()).toEqual(moved)
  })

  it('takes no track of a file of another length', async () => {
    const made = setup({
      others: [source('nineanime', { skipTimes: theirs }), source('bee')],
      files: {
        ...texts,
        ...playlistsOf('nineanime', 1420),
        ...playlistsOf('bee', 1449.7),
      },
    })
    await load(made, guessed)
    expect(skips()[0]).toEqual(['Opening', 60, 150])
  })

  it.each([
    ['changes length', segment('Opening', 660, 750)],
    ['leaves the video', segment('Ending', 1380, 1465)],
  ])('rejects a segment that %s', async (_name, times) => {
    const others = [source('bee', { skipTimes: [times] })]
    await load(setup({ others }))
    expect(skips()).toEqual([])
  })

  it('keeps the guess when the alignment is not reliable', async () => {
    const made = setup({ files: { ...texts, 'bee.en': cueStarts(97) } })
    await load(made, guessed)
    expect(skips()[0]).toEqual(['Opening', 60, 150])
  })

  it('never aligns a dub by subtitle files', async () => {
    const playing = source('sun', { audioLanguage: 'en' })
    const donor = source('bee', { skipTimes: theirs, audioLanguage: 'en' })
    const made = setup({ playing, others: [], dub: [playing, donor] })
    await load(made)
    expect(skips()).toEqual([])
    const read = made.fetchImpl.mock.calls.map(([url]) => url)
    expect(read.some((url) => url.includes('/vtt/'))).toBe(false)
  })

  it('publishes what is known before the files are read', async () => {
    const playing = source('sun', {
      skipTimes: [segment('Opening', 100, 190)],
    })
    const made = setup({ playing })
    void loadChapters(made.ctx, DURATION, () => new Promise(() => {}))
    expect(skips()).toEqual([['Opening', 100, 190]])
    await settle()
    expect(skips()).toEqual([['Opening', 100, 190], moved[1]])
  })

  it('keeps a guess the viewer is already inside', async () => {
    const made = setup()
    made.ctx.video.currentTime = 70
    const near = [segment('Opening', 26, 114), guessed[1]]
    await load(made, near)
    expect(skips()).toEqual([['Opening', 26, 114], moved[1]])
  })

  it('leaves a newer source alone when the answer is late', async () => {
    const made = setup()
    await loadChapters(made.ctx, DURATION, async () => [])
    made.ctx.playing = source('other')
    await settle()
    expect(skips()).toEqual([])
  })
})

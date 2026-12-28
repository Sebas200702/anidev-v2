/**
 * An `opensubtitles` track with nothing of the playing file to compare with
 * is still checked to be the right episode.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { subtitlesOf } from '@player/engines/episode/selection'
import { resetSession } from '@player/engines/episode/session'
import { cueStarts } from '@player/__tests__/support/cue-lists'
import {
  reference,
  rig,
  settle,
  show,
  subtitle,
} from '@player/__tests__/support/subtitle-sync-rig'

const list = [subtitle(1, 'bee', 'en'), subtitle(2, 'opensubtitles', 'es')]

const open = async (spanish: readonly number[], english = reference) => {
  const setup = rig(list, { 'bee.en': english, 'opensubtitles.es': spanish })
  show(setup)
  await settle()
  return setup
}

const languages = ({ ctx }: ReturnType<typeof rig>) =>
  subtitlesOf(ctx).map(({ srcLang }) => srcLang)

beforeEach(() => resetSession())

describe('episode check of opensubtitles', () => {
  it('hides a track of another episode', async () => {
    expect(languages(await open(cueStarts(97)))).toEqual(['en'])
  })

  it('shows the right episode unmoved, its shift being unknown', async () => {
    const later = reference.map((at) => at + 12)
    const setup = await open(later)
    setup.shown().load(later)
    expect(languages(setup)).toEqual(['en', 'es'])
    expect(setup.shown().startTimes).toEqual(later)
  })

  it('shows the track when the other one says too little', async () => {
    expect(languages(await open(cueStarts(97), [4, 9]))).toEqual(['en', 'es'])
  })

  it('does not check a track of another provider', async () => {
    const setup = rig([list[0], subtitle(3, 'hop', 'es')], {
      'bee.en': reference,
      'hop.es': cueStarts(97),
    })
    show(setup)
    await settle()
    expect(setup.fetchImpl).not.toHaveBeenCalled()
  })
})

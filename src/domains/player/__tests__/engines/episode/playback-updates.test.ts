/**
 * The playback list changes while a source plays: cached answers follow the
 * files, not the positions, and new evidence is used without a viewer action.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadChapters } from '@player/engines/episode/load-chapters'
import { subtitlesOf } from '@player/engines/episode/selection'
import { resetSession } from '@player/engines/episode/session'
import { showSubtitles } from '@player/engines/episode/subtitle-sync'
import {
  DURATION,
  moved,
  shortCut,
  skips,
  source,
  theirs,
} from '@player/__tests__/support/moved-segments-rig'
import {
  arrive,
  isOnTime,
  make,
  playEnglish,
  track,
} from '@player/__tests__/support/playback-update-rig'
import { reference, settle } from '@player/__tests__/support/subtitle-sync-rig'

const alone = [track(1, 'sun', 'en'), track(2, 'sun', 'es')]
const both = [...alone, track(3, 'bee', 'en')]
const bee = source('bee', { skipTimes: theirs })

beforeEach(() => resetSession())

describe('a playback list that grows', () => {
  it('corrects the shown track and adds the skips by itself', async () => {
    const setup = make(alone, [source('sun')])
    const fetchSegments = vi.fn(async () => [])
    await loadChapters(setup.ctx, DURATION, fetchSegments)
    await playEnglish(setup)
    setup.shown('en').load(shortCut)
    expect(isOnTime(setup)).toBe(false)

    arrive(setup, both, [source('sun'), bee])
    await settle()

    expect(isOnTime(setup)).toBe(true)
    expect(skips()).toEqual(moved)
    expect(fetchSegments).toHaveBeenCalledTimes(1)
  })

  it('does nothing for a re-signed, reordered or shorter list', async () => {
    const setup = make(both, [source('sun'), bee])
    const fetchSegments = vi.fn(async () => [])
    await loadChapters(setup.ctx, DURATION, fetchSegments)
    await playEnglish(setup)
    setup.shown('en').load(shortCut)
    const reads = setup.fetchImpl.mock.calls.length
    const built = setup.elements.length

    arrive(
      setup,
      [track(1, 'sun', 'es', 'again'), track(2, 'sun', 'en', 'again')],
      [source('sun')]
    )
    await settle()

    expect(setup.fetchImpl.mock.calls).toHaveLength(reads)
    expect(setup.elements).toHaveLength(built)
    expect(isOnTime(setup)).toBe(true)
  })
})

describe('a playback list that shrinks', () => {
  it('keeps the correction after switching away and back', async () => {
    const setup = make(both, [source('sun'), bee])
    await playEnglish(setup)
    arrive(
      setup,
      [track(1, 'sun', 'es', 'again'), track(2, 'sun', 'en', 'again')],
      [source('sun')]
    )
    setup.ctx.playing = source('bee')
    await playEnglish(setup)
    setup.ctx.playing = source('sun')

    await playEnglish(setup)
    setup.shown('en').load(shortCut)

    expect(isOnTime(setup)).toBe(true)
  })

  it('keeps a borrowed correction after its reference left', async () => {
    const setup = make(
      [track(1, 'sun', 'es'), track(2, 'bee', 'en')],
      [source('sun')]
    )
    await playEnglish(setup)
    setup.shown('en').load(shortCut)
    expect(isOnTime(setup)).toBe(true)

    setup.ctx.data = { ...setup.data(), subtitles: [track(1, 'bee', 'en')] }
    await playEnglish(setup)
    setup.shown('en').load(shortCut)

    expect(isOnTime(setup)).toBe(true)
  })

  it('keeps a ruled-out track out, and only that file', async () => {
    const wrong = track(2, 'opensubtitles', 'en')
    const setup = make([track(1, 'sun', 'es'), wrong], [source('sun')])
    await playEnglish(setup)
    expect(subtitlesOf(setup.ctx).map((held) => held.srcLang)).toEqual(['es'])

    arrive(
      setup,
      [track(1, 'opensubtitles', 'en', 'again'), track(2, 'sun', 'es')],
      [source('sun')]
    )

    expect(subtitlesOf(setup.ctx).map((held) => held.srcLang)).toEqual(['es'])
  })
})

describe('an alignment against a reference proved wrong later', () => {
  it('is computed again on a fresh element', async () => {
    // The preferred own track is the wrong one, and nothing shows it yet.
    const list = [
      track(1, 'sun', 'en'),
      track(2, 'sun', 'de'),
      track(3, 'hop', 'fr'),
    ]
    const setup = make(list, [source('sun')])
    showSubtitles(setup.ctx, subtitlesOf(setup.ctx), 'FR')
    await settle()
    setup.shown('fr').load(reference)
    expect(isOnTime(setup, 'fr')).toBe(false)
    const first = setup.shown('fr')

    arrive(setup, [...list, track(4, 'bee', 'en')], [source('sun'), bee])
    await settle()
    setup.shown('fr').load(reference)

    expect(setup.shown('fr')).not.toBe(first)
    expect(isOnTime(setup, 'fr')).toBe(true)
  })
})

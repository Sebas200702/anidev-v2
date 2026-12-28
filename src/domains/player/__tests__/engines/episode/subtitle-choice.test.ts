/**
 * Which borrowed subtitle tracks are left out, or shown as they are.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { subtitlesOf } from '@player/engines/episode/selection'
import {
  episodeSessionStore,
  resetSession,
} from '@player/engines/episode/session'
import { cueStarts } from '@player/__tests__/support/cue-lists'
import {
  earlierBy,
  reference,
  rig,
  settle,
  show,
  subtitle,
  tracks,
} from '@player/__tests__/support/subtitle-sync-rig'

beforeEach(() => resetSession())

describe('showSubtitles with a track it cannot move', () => {
  it('leaves out a track of another episode', async () => {
    const setup = rig(tracks, {
      'sun.en': reference,
      'bee.es': cueStarts(97),
    })
    show(setup)
    await settle()
    expect(subtitlesOf(setup.ctx).map(({ srcLang }) => srcLang)).toEqual(['en'])
    const session = episodeSessionStore.getState()
    expect(session.subtitles.map(({ srcLang }) => srcLang)).toEqual(['en'])
    expect(session.subtitleLanguage).toBeNull()
  })

  it('takes the next track of the language after another episode', async () => {
    const candidate = earlierBy(5)
    const setup = rig([...tracks, subtitle(3, 'opensubtitles', 'es')], {
      'sun.en': reference,
      'bee.es': cueStarts(97),
      'opensubtitles.es': candidate,
    })
    show(setup)
    await settle()
    setup.shown().load(candidate)
    expect(setup.shown().src).toBe('/vtt/opensubtitles.es')
    expect(setup.shown().startTimes[3]).toBeCloseTo(candidate[3] + 5, 1)
    expect(episodeSessionStore.getState().subtitleLanguage).toBe('es')
  })

  it.each([
    ['own', 'sun', 'sun'],
    ['same-file', 'aniyan', 'nineanime'],
  ])('leaves a %s track untouched', async (_name, playing, provider) => {
    const list = [
      subtitle(1, 'sun', 'en'),
      subtitle(2, provider, 'es'),
      subtitle(4, playing, 'en'),
    ]
    const setup = rig(list, {}, playing)
    show(setup)
    await settle()
    setup.shown().load([10, 20])
    expect(setup.shown().startTimes).toEqual([10, 20])
    expect(setup.fetchImpl).not.toHaveBeenCalled()
  })

  it('shows the track as it is without a reference', async () => {
    const setup = rig([subtitle(2, 'bee', 'es')], {})
    show(setup)
    await settle()
    expect(setup.fetchImpl).not.toHaveBeenCalled()
    expect(subtitlesOf(setup.ctx)).toHaveLength(1)
  })

  it.each([
    ['a failed fetch', {}],
    ['an unparsable file', { 'sun.en': reference, 'bee.es': '<html></html>' }],
    ['a nearly empty reference', { 'sun.en': [3, 9], 'bee.es': cueStarts(97) }],
  ])('keeps the track after %s', async (_name, files) => {
    const setup = rig(tracks, files)
    show(setup)
    await settle()
    setup.shown().load([10, 20])
    expect(setup.shown().startTimes).toEqual([10, 20])
    expect(subtitlesOf(setup.ctx)).toHaveLength(2)
  })

  it('leaves a newer source alone when the answer is late', async () => {
    const setup = rig(tracks, {
      'sun.en': reference,
      'bee.es': cueStarts(97),
    })
    show(setup)
    const element = setup.shown()
    element.load([10, 20])
    setup.ctx.playing = { ...setup.ctx.playing, id: '1.moon.sub' } as never
    await settle()
    expect(element.startTimes).toEqual([10, 20])
    expect(setup.elements).toHaveLength(2)
  })

  it('does not wait for the files before showing the tracks', () => {
    const setup = rig(tracks, {})
    setup.fetchImpl.mockImplementation(
      vi.fn(() => new Promise(() => {})) as never
    )
    show(setup)
    expect(setup.elements).toHaveLength(2)
  })
})

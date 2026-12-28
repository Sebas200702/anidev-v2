/**
 * Two tracks of one source that disagree: the one timed for another file is
 * found by the file lengths, moved, and no longer used as a reference.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { subtitlesOf } from '@player/engines/episode/selection'
import { patchSession, resetSession } from '@player/engines/episode/session'
import { showSubtitles } from '@player/engines/episode/subtitle-sync'
import {
  playlistsOf,
  reference,
  rig,
  settle,
  subtitle,
  withSources,
} from '@player/__tests__/support/subtitle-sync-rig'

/** The same lines timed for a shorter cut of the episode. */
const shortCut = reference.map((at) => (at < 700 ? at + 0.9 : at - 7.1))

const own = [subtitle(1, 'sun', 'en'), subtitle(2, 'sun', 'es')]
const bee = subtitle(3, 'bee', 'en')
const files = {
  'sun.en': shortCut,
  'sun.es': reference,
  'bee.en': shortCut,
}

const open = async (
  language: string,
  {
    list = [...own, bee],
    texts = { ...files, ...playlistsOf('bee', 1420) },
    format = 'hls',
  }: {
    list?: ReturnType<typeof subtitle>[]
    texts?: Parameters<typeof rig>[1]
    format?: string
  } = {}
) => {
  const setup = rig(list, texts)
  withSources(setup, ['sun', 'bee'], 1449.7, format)
  const tracks = subtitlesOf(setup.ctx)
  patchSession({ subtitles: tracks, subtitleLanguage: language })
  showSubtitles(setup.ctx, tracks, language.toUpperCase())
  await settle()
  return setup
}

const read = (setup: ReturnType<typeof rig>, name: string) =>
  setup.fetchImpl.mock.calls.filter(([url]) => url.includes(name)).length

beforeEach(() => resetSession())

describe('own tracks that disagree', () => {
  it('moves the shown track timed for the other length', async () => {
    const setup = await open('en')
    setup.shown('en').load(shortCut)
    const moved = setup.shown('en').startTimes
    expect(moved[20]).toBeCloseTo(reference[20], 1)
    expect(moved.at(-1)).toBeCloseTo(reference.at(-1) as number, 1)
  })

  it('leaves the shown track that is in sync', async () => {
    const setup = await open('es')
    setup.shown('es').load(reference)
    expect(setup.shown('es').startTimes).toEqual(reference)
  })

  it('reads no playlist when the two tracks agree within 1 s', async () => {
    const setup = await open('en', {
      texts: { ...files, 'sun.en': reference.map((at) => at + 0.6) },
    })
    setup.shown('en').load(shortCut)
    expect(setup.shown('en').startTimes).toEqual(shortCut)
    expect(read(setup, '/hls/')).toBe(0)
  })

  it.each([
    [
      'the other file lasts the same',
      { ...files, ...playlistsOf('bee', 1449) },
    ],
    ['the playlist cannot be read', files],
  ])('leaves both as they are when %s', async (_name, texts) => {
    const setup = await open('en', { texts })
    setup.shown('en').load(shortCut)
    expect(setup.shown('en').startTimes).toEqual(shortCut)
  })

  it('takes no evidence from an mp4 source', async () => {
    const setup = await open('en', { format: 'mp4' })
    setup.shown('en').load(shortCut)
    expect(setup.shown('en').startTimes).toEqual(shortCut)
  })

  it('leaves the wrong track out of the references', async () => {
    const setup = await open('fr', {
      list: [...own, bee, subtitle(4, 'bee', 'fr')],
      texts: { ...files, 'bee.fr': shortCut, ...playlistsOf('bee', 1420) },
    })
    setup.shown('fr').load(shortCut)
    expect(setup.shown('fr').startTimes.at(-1)).toBeCloseTo(
      reference.at(-1) as number,
      1
    )
  })
})

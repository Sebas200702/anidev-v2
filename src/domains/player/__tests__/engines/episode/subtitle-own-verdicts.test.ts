/**
 * A verdict about two own tracks is kept only once it is settled.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { subtitlesOf } from '@player/engines/episode/selection'
import { resetSession } from '@player/engines/episode/session'
import { showSubtitles } from '@player/engines/episode/subtitle-sync'
import {
  playlistsOf,
  reference,
  rig,
  settle,
  subtitle,
  withSources,
} from '@player/__tests__/support/subtitle-sync-rig'

const shortCut = reference.map((at) => (at < 700 ? at + 0.9 : at - 7.1))
const texts = {
  'sun.en': shortCut,
  'sun.es': reference,
  'bee.en': shortCut,
  ...playlistsOf('bee', 1420),
}

const make = (duration?: number) => {
  const list = [
    subtitle(1, 'sun', 'en'),
    subtitle(2, 'sun', 'es'),
    subtitle(3, 'bee', 'en'),
  ]
  const setup = rig(list, texts)
  withSources(setup, ['sun', 'bee'], duration)
  return setup
}

const show = async ({ ctx }: ReturnType<typeof rig>) => {
  showSubtitles(ctx, subtitlesOf(ctx), 'EN')
  await settle()
}

const isMoved = (setup: ReturnType<typeof rig>) => {
  setup.shown('en').load(shortCut)
  const last = setup.shown('en').startTimes.at(-1) as number
  return Math.abs(last - (reference.at(-1) as number)) < 0.5
}

const playlistReads = ({ fetchImpl }: ReturnType<typeof rig>) =>
  fetchImpl.mock.calls.filter(([url]) => url.includes('/hls/')).length

beforeEach(() => resetSession())

describe('own track verdicts', () => {
  it('waits for the duration and then moves the track by itself', async () => {
    const setup = make(Number.NaN)
    await show(setup)
    Object.assign(setup.ctx.video, { duration: 1449.7 })
    setup.ctx.video.dispatchEvent(new Event('durationchange'))
    await settle()
    expect(isMoved(setup)).toBe(true)
  })

  it('takes the length noted for the source over the element', async () => {
    const setup = make(Number.NaN)
    setup.ctx.durations = { '1.sun.sub': 1449.7 }
    await show(setup)
    expect(isMoved(setup)).toBe(true)
  })

  it.each(['/hls/bee/media', '/vtt/bee.en', '/vtt/sun.es'])(
    'asks again after an aborted read of %s',
    async (address) => {
      const setup = make()
      const read = setup.fetchImpl.getMockImplementation() as (
        url: string
      ) => Promise<Response>
      let isAborted = false
      setup.fetchImpl.mockImplementation(async (url: string) => {
        if (!isAborted && url.endsWith(address)) {
          isAborted = true
          throw new DOMException('Aborted', 'AbortError')
        }
        return read(url)
      })
      await show(setup)
      expect(isMoved(setup)).toBe(false)
      await show(setup)
      expect(isMoved(setup)).toBe(true)
    }
  )

  it('does not compute a settled verdict again', async () => {
    const setup = make()
    await show(setup)
    const reads = playlistReads(setup)
    await show(setup)
    expect(reads).toBeGreaterThan(0)
    expect(playlistReads(setup)).toBe(reads)
    expect(isMoved(setup)).toBe(true)
  })
})

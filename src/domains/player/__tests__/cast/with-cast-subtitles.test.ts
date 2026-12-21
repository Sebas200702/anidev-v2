/**
 * Tests for the receiver subtitles the cast decorator keeps in sync.
 *
 * @module domains/player/__tests__/cast/with-cast-subtitles
 */
import { withCast } from '@player/cast/engine'
import type { CastTarget } from '@player/types'
import { describe, expect, it, vi } from 'vitest'
import {
  fakeBackend,
  fakeControl,
  fakeEngine,
  makeController,
  targetOf,
} from './helpers'

const ORIGIN = () => 'https://anidev.app'

const track = (language: string) => ({
  url: `/api/stream/1/${language}.vtt`,
  language,
  label: language,
})

/** Casts a target whose subtitle list and picks the test drives. */
const cast = async (initial: string[]) => {
  const fake = fakeControl({ position: 77 })
  const google = fakeBackend('google', async (_t, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const local = fakeEngine()
  let languages = initial
  let notify: (language: string | null) => void = () => undefined
  const stop = vi.fn()
  local.engine.castTarget = vi.fn(
    (): CastTarget =>
      targetOf({
        textTracks: languages.map(track),
        watchTextTrack: (listener) => {
          notify = listener
          return stop
        },
      })
  )
  const wrapped = withCast(local.engine, controller, ORIGIN)
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  await controller.toggle()
  return {
    fake,
    wrapped,
    stop,
    controller,
    pick: (language: string | null) => notify(language),
    setLanguages: (next: string[]) => {
      languages = next
    },
  }
}

describe('withCast subtitles', () => {
  it('switches the receiver track without reloading when the viewer picks a language', async () => {
    const { fake, pick, wrapped } = await cast(['en', 'es'])
    pick('es')
    expect(fake.control.setTextTrack).toHaveBeenCalledWith('es')
    expect(fake.control.load).not.toHaveBeenCalled()
    wrapped.destroy()
  })

  it('turns the receiver subtitles off when the viewer hides them', async () => {
    const { fake, pick, wrapped } = await cast(['en'])
    pick(null)
    expect(fake.control.setTextTrack).toHaveBeenCalledWith(null)
    wrapped.destroy()
  })

  it('reloads at the TV position when the episode gains subtitle languages', async () => {
    const { fake, pick, setLanguages, wrapped } = await cast(['en'])
    setLanguages(['en', 'es'])
    pick('es')
    await Promise.resolve()
    expect(fake.control.load).toHaveBeenCalledTimes(1)
    expect(fake.control.load).toHaveBeenCalledWith(
      expect.objectContaining({
        startAt: 77,
        textTracks: [
          expect.objectContaining({ language: 'en' }),
          expect.objectContaining({ language: 'es' }),
        ],
      })
    )
    pick('en')
    expect(fake.control.setTextTrack).toHaveBeenCalledWith('en')
    expect(fake.control.load).toHaveBeenCalledTimes(1)
    wrapped.destroy()
  })

  it('stops following the picks when the session ends', async () => {
    const { controller, stop, wrapped } = await cast(['en'])
    await controller.toggle()
    expect(stop).toHaveBeenCalled()
    wrapped.destroy()
  })
})

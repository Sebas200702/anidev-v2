/**
 * Tests for playback rate and subtitle style following the cast (S8).
 *
 * @module domains/player/__tests__/cast/with-cast-settings
 */
import { withCast } from '@player/cast/engine'
import { followSettings, type CastSettings } from '@player/cast/engine/settings'
import { toCastTextStyle } from '@player/cast/text-style'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import type { SubtitleStyle } from '@player/types'
import { describe, expect, it, vi } from 'vitest'
import {
  fakeBackend,
  fakeControl,
  fakeEngine,
  makeController,
  targetOf,
} from './helpers'

const ORIGIN = () => 'https://anidev.app'

const fakeSettings = (rate = 1.5) => {
  const styleWatchers = new Set<(style: SubtitleStyle) => void>()
  const rateWatchers = new Set<(rate: number) => void>()
  const settings: CastSettings = {
    getRate: () => rate,
    watchRate: (listener) => {
      rateWatchers.add(listener)
      return () => rateWatchers.delete(listener)
    },
    getStyle: () => DEFAULT_SUBTITLE_STYLE,
    watchStyle: (listener) => {
      styleWatchers.add(listener)
      return () => styleWatchers.delete(listener)
    },
  }
  return {
    settings,
    styleWatchers,
    changeStyle: (style: SubtitleStyle) => {
      for (const watcher of styleWatchers) watcher(style)
    },
    changeRate: (next: number) => {
      for (const watcher of rateWatchers) watcher(next)
    },
  }
}

const setup = (settings?: CastSettings) => {
  const fake = fakeControl({ position: 100 })
  const google = fakeBackend('google', async (_target, hooks) => {
    hooks.onConnected('Living room')
    return fake.control
  })
  const controller = makeController(google.backend)
  const local = fakeSettings()
  const engine = fakeEngine()
  engine.engine.castTarget = () => targetOf({ position: 42 })
  const wrapped = withCast(
    engine.engine,
    controller,
    ORIGIN,
    settings ?? local.settings
  )
  controller.refresh()
  google.state.hooks?.onAvailability('unknown')
  return { fake, controller, local, engine, wrapped }
}

describe('withCast playback rate and subtitle style (S8)', () => {
  it('loads the next media with the current rate and style', async () => {
    const { fake, controller, wrapped } = setup()
    await controller.toggle()
    await wrapped.load({} as never, {
      startAt: 0,
      signal: new AbortController().signal,
    })
    expect(fake.control.load).toHaveBeenCalledWith(
      expect.objectContaining({
        playbackRate: 1.5,
        textStyle: toCastTextStyle(DEFAULT_SUBTITLE_STYLE),
      })
    )
  })

  it('sends a rate set on the engine to the session', async () => {
    const { fake, controller, engine, wrapped } = setup()
    await controller.toggle()
    wrapped.setRate(2)
    expect(fake.control.setRate).toHaveBeenCalledWith(2)
    expect(engine.engine.setRate).toHaveBeenCalledWith(2)
  })

  it('forwards a speed change to the receiver while casting', async () => {
    const { fake, controller, local } = setup()
    await controller.toggle()
    local.changeRate(2)
    expect(fake.control.setRate).toHaveBeenCalledWith(2)
  })

  it('follows the store when the Speed menu bypasses the engine', async () => {
    const { fake, controller, wrapped } = setup(
      (await import('@player/cast/engine/settings')).playerCastSettings
    )
    await controller.toggle()
    playerStore.setState((state) => ({
      playback: { ...state.playback, rate: 1.25 },
    }))
    expect(fake.control.setRate).toHaveBeenCalledWith(1.25)
    wrapped.destroy()
  })

  it('forwards a style change to the receiver while casting', async () => {
    const { fake, controller, local } = setup()
    await controller.toggle()
    const bigger = { ...DEFAULT_SUBTITLE_STYLE, size: 180 }
    local.changeStyle(bigger)
    expect(fake.control.setTextStyle).toHaveBeenCalledWith(
      toCastTextStyle(bigger)
    )
  })

  it('falls back to the default style when the prefs are missing', async () => {
    const { fake, controller } = setup(
      (await import('@player/cast/engine/settings')).playerCastSettings
    )
    await controller.toggle()
    const prefs = playerStore.getState().prefs
    playerStore.setState({ prefs: { ...prefs, subtitles: undefined } } as never)
    playerStore.setState({ prefs })
    expect(fake.control.setTextStyle).toHaveBeenCalledWith(
      toCastTextStyle(DEFAULT_SUBTITLE_STYLE)
    )
  })

  it('makes no cast call when nothing is cast', () => {
    const { fake, local, wrapped, engine } = setup()
    wrapped.setRate(2)
    local.changeRate(2)
    local.changeStyle({ ...DEFAULT_SUBTITLE_STYLE, size: 180 })
    expect(engine.engine.setRate).toHaveBeenCalledWith(2)
    expect(fake.control.setRate).not.toHaveBeenCalled()
    expect(fake.control.setTextStyle).not.toHaveBeenCalled()
  })

  it('stops watching the settings when destroyed', () => {
    const { local, wrapped } = setup()
    expect(local.styleWatchers.size).toBe(1)
    wrapped.destroy()
    expect(local.styleWatchers.size).toBe(0)
  })
})

describe('TV volume', () => {
  it('moves only when the viewer moves theirs', () => {
    const setVolume = vi.fn()
    let move: (volume: number) => void = () => undefined
    const stop = followSettings(
      { control: { setVolume } } as never,
      {
        watchRate: () => () => undefined,
        watchStyle: () => () => undefined,
        watchVolume: (listener: (volume: number) => void) => {
          move = listener
          return () => undefined
        },
      } as never
    )

    expect(setVolume).not.toHaveBeenCalled()
    move(0.3)
    expect(setVolume).toHaveBeenCalledWith(0.3)
    stop()
  })
})

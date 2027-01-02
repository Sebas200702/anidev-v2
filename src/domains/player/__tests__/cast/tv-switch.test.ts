import { senderMessage } from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import {
  createTvModel,
  reduceTv,
  tvView,
  type TvEvent,
  type TvModel,
} from '@player/cast/tv-screen'
import { describe, expect, it } from 'vitest'

const run = (events: TvEvent[], model: TvModel = createTvModel()) =>
  events.reduce((current, event) => reduceTv(current, event).model, model)

const switching = (isOn: boolean): TvEvent => ({
  type: 'message',
  message: parseSenderMessage(
    senderMessage({ type: 'switching', isOn, to: 'audio' })
  )!,
  now: 0,
})

const player = (state: 'loading' | 'playing'): TvEvent => ({
  type: 'player',
  state,
  position: 0,
  duration: 90,
  now: 0,
})

describe('switching between video and audio, on the TV', () => {
  it('says so until the other one plays', () => {
    const asked = run([switching(true), player('loading')])
    const loaded = run(
      [{ type: 'load', isPage: false }, player('loading')],
      asked
    )
    const playing = run([player('playing')], loaded)

    expect(tvView(asked, 0).switching).toBe('audio')
    expect(tvView(loaded, 0).switching).toBe('audio')
    expect(tvView(playing, 0).switching).toBeUndefined()
  })

  it('leaves when the sender gives up', () => {
    const model = run([switching(true), switching(false)])

    expect(tvView(model, 0).switching).toBeUndefined()
  })
})

describe('a source that did not load, on the TV', () => {
  it('is asked for again with OK', () => {
    const failed = { ...createTvModel(), state: 'error' as const }
    const key = { type: 'key' as const, key: 'Enter', now: 0 }

    expect(reduceTv(failed, key).command).toEqual({ type: 'retry' })
  })
})

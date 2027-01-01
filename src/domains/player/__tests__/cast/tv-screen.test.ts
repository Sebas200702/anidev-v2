import { describe, expect, it } from 'vitest'

import { senderMessage } from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import {
  createTvModel,
  reduceTv,
  tvView,
  type TvEvent,
  type TvModel,
} from '@player/cast/tv-screen'

const run = (events: TvEvent[], model: TvModel = createTvModel()) =>
  events.reduce((current, event) => reduceTv(current, event).model, model)

const episode = parseSenderMessage(
  senderMessage({
    type: 'episode',
    episode: {
      seriesTitle: 'Frieren',
      skips: [{ label: 'Skip opening', start: 60, end: 150 }],
      next: { number: 8, title: 'Frieren the Slayer' },
    },
  })
)!

const player = (
  state: 'playing' | 'paused' | 'idle' | 'buffering' | 'loading',
  position: number,
  now = 0
): TvEvent => ({ type: 'player', state, position, duration: 1450, now })

const key = (name: string, now = 0): TvEvent => ({
  type: 'key',
  key: name,
  now,
})

const playing = (position: number) =>
  run([
    { type: 'message', message: episode, now: 0 },
    player('playing', position),
  ])

describe('tv screen', () => {
  it('starts on the splash and follows the player', () => {
    expect(tvView(createTvModel(), 0).screen).toBe('idle')
    expect(tvView(run([player('loading', 0)]), 0).screen).toBe('loading')
    expect(tvView(playing(10), 0).screen).toBe('watching')
  })

  it('shows the info bar on up and hides it after five seconds', () => {
    const model = run([key('ArrowUp', 1000)], playing(10))

    expect(tvView(model, 5000).showInfo).toBe(true)
    expect(tvView(model, 6500).showInfo).toBe(false)
    expect(tvView(run([key('ArrowDown', 1500)], model), 1600).showInfo).toBe(
      false
    )
  })

  it('keeps the info bar while paused', () => {
    const model = run([player('paused', 20)], playing(10))

    expect(tvView(model, 99_000)).toMatchObject({
      screen: 'paused',
      showInfo: true,
    })
  })

  it('covers a paused picture only after six quiet seconds', () => {
    const paused = run([player('paused', 20, 1000)], playing(10))
    const details = (model: TvModel, now: number) =>
      tvView(model, now).showDetails

    expect(details(paused, 1000)).toBe(false)
    expect(details(paused, 6900)).toBe(false)
    expect(details(paused, 7000)).toBe(true)
    const polled = run([player('paused', 20, 6500)], paused)
    expect(details(polled, 7000)).toBe(true)
    const touched = run([key('ArrowUp', 6000)], paused)
    expect(details(touched, 7000)).toBe(false)
    expect(details(touched, 12_000)).toBe(true)
    const resumed = run([player('playing', 21, 8000)], paused)
    expect(details(resumed, 9000)).toBe(false)
  })

  it('lifts the subtitles over the info bar and the ticket', () => {
    expect(tvView(playing(10), 0).subtitleFloor).toBe(0)
    const ticket = tvView(playing(70), 0).subtitleFloor
    const bar = tvView(run([key('ArrowUp')], playing(10)), 0).subtitleFloor
    expect(ticket).toBeGreaterThan(0)
    expect(bar).toBeGreaterThan(ticket)
  })

  it('keeps a closed card closed when the facts of the episode grow', () => {
    const closed = run([key('GoBack')], playing(1440))
    const richer = parseSenderMessage(
      senderMessage({
        type: 'episode',
        episode: {
          seriesTitle: 'Sousou no Frieren',
          next: { number: 8, title: 'Frieren the Slayer' },
        },
      })
    )!
    const model = run(
      [
        { type: 'message', message: richer, now: 10 },
        player('playing', 1441, 20),
      ],
      closed
    )

    expect(model.episode?.seriesTitle).toBe('Sousou no Frieren')
    expect(tvView(model, 30).upNext).toBe(undefined)
  })

  it('turns remote keys into player commands', () => {
    const model = playing(10)

    expect(reduceTv(model, key('Enter')).command).toEqual({ type: 'toggle' })
    expect(reduceTv(model, key('ArrowRight')).command).toEqual({
      type: 'seek',
      to: 20,
    })
    expect(reduceTv(model, key('ArrowLeft')).command).toEqual({
      type: 'seek',
      to: 0,
    })
    expect(reduceTv(createTvModel(), key('Enter')).command).toBe(undefined)
  })

  it('offers to skip inside the segment and OK takes it', () => {
    const model = playing(70)

    expect(tvView(model, 0).skip).toMatchObject({ end: 150 })
    expect(reduceTv(model, key('Enter')).command).toEqual({
      type: 'seek',
      to: 150,
    })
    expect(tvView(playing(200), 0).skip).toBe(undefined)
  })

  it('offers the next episode at the end and Back closes the card', () => {
    const model = playing(1440)

    expect(tvView(model, 0).upNext).toMatchObject({ seconds: 8 })
    expect(reduceTv(model, key('Enter')).command).toEqual({ type: 'next' })
    const closed = run([key('GoBack')], model)
    expect(tvView(closed, 0).upNext).toBe(undefined)
  })

  it('asks for the next episode once when the countdown ends', () => {
    const model = run([player('playing', 1440, 1000)], playing(1430))
    const early = reduceTv(model, { type: 'tick', now: 5000 })
    const due = reduceTv(early.model, { type: 'tick', now: 9100 })

    expect(early.command).toBe(undefined)
    expect(due.command).toEqual({ type: 'next' })
    expect(reduceTv(due.model, { type: 'tick', now: 9200 }).command).toBe(
      undefined
    )
  })

  it('hides what the sender turned off', () => {
    const ui = parseSenderMessage(
      senderMessage({
        type: 'ui',
        ui: {
          accent: '#ff7eb6',
          episodeTitle: true,
          progressBar: true,
          clock: false,
          upNext: false,
          skipTicket: false,
        },
      })
    )!
    const model = run([{ type: 'message', message: ui, now: 0 }], playing(70))

    expect(tvView(model, 0)).toMatchObject({ showClock: false })
    expect(tvView(model, 0).skip).toBe(undefined)
  })

  it('shows a remote seek for a moment', () => {
    const model = reduceTv(playing(100), key('ArrowRight', 1000)).model

    expect(tvView(model, 1500)).toMatchObject({
      screen: 'seeking',
      seekDelta: 10,
    })
    expect(tvView(model, 3000).screen).toBe('watching')
  })

  it('announces a setting changed during playback, not the first one', () => {
    const styled = (size: number): TvEvent => ({
      type: 'message',
      message: parseSenderMessage(
        senderMessage({
          type: 'subtitle-style',
          style: { ...createTvModel().style, size },
        })
      )!,
      now: 0,
    })
    const first = run([styled(120)], playing(10))

    expect(tvView(first, 0).toast).toBe(undefined)
    expect(tvView(run([styled(120)], first), 0).toast).toBe(undefined)
    expect(tvView(run([styled(150)], first), 0).toast).toBe(
      'Subtitle style updated'
    )
  })
})

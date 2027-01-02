import { bottomPercent } from '@player/utils/subtitle-style/util'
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

  it('drops the ticket when there are no subtitles under it', () => {
    const on = run([{ type: 'text', isOn: true }], playing(70))
    const barOn = run([key('ArrowUp')], on)
    const off = playing(70)
    const barOff = run([key('ArrowUp')], off)
    const bottom = (model: TvModel) => tvView(model, 0).cardBottom

    expect(bottom(off)).toBeLessThan(bottom(on))
    expect(bottom(off)).toBeLessThan(bottom(barOff))
    expect(bottom(barOff)).toBeLessThan(bottom(barOn))
  })

  it('stacks the bar, the preview, the subtitles and the ticket', () => {
    const subbed = run([{ type: 'text', isOn: true }], playing(70))
    const still = tvView(subbed, 60_000)
    const ticket = tvView(subbed, 0)
    const bar = tvView(run([key('ArrowUp')], subbed), 0)
    const seeking = tvView({ ...subbed, aim: { to: 80, until: 1000 } }, 0)

    expect(still.subtitleFloor).toBe(0)
    expect(ticket.subtitleFloor).toBe(0)
    expect(bar.subtitleFloor).toBeGreaterThan(0)
    expect(seeking.subtitleFloor).toBeGreaterThan(bar.subtitleFloor)
    // The ticket clears two lines of subtitles wherever they are.
    for (const view of [ticket, bar])
      expect(view.cardBottom).toBeGreaterThan(
        bottomPercent(Math.max(20, view.subtitleFloor)) + 10
      )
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
    expect(reduceTv(createTvModel(), key('Enter')).command).toBe(undefined)
  })

  it('toggles once however long OK is held', () => {
    const held = { ...key('Enter'), repeat: true }

    expect(reduceTv(playing(10), held).command).toBe(undefined)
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

  it('hides the skip ticket after five seconds until the remote is used', () => {
    const model = run([player('playing', 70, 1000)], playing(10))

    expect(tvView(model, 5900).skip).toBeDefined()
    expect(tvView(model, 6000).skip).toBe(undefined)
    expect(reduceTv(model, key('Enter', 7000)).command).toEqual({
      type: 'toggle',
    })
    const shown = run([key('ArrowUp', 8000)], model)
    expect(tvView(shown, 9000).skip).toBeDefined()
  })

  it('shows the episode picture with the raised bar unless switched off', () => {
    const raised = run([key('ArrowUp')], playing(200))

    expect(tvView(raised, 0).showThumbnail).toBe(true)
    expect(tvView(playing(200), 0).showThumbnail).toBe(false)
    const off = { ...raised, ui: { ...raised.ui, thumbnails: false } }
    expect(tvView(off, 0).showThumbnail).toBe(false)
  })

  it('announces what the sender says it changed', () => {
    const message = parseSenderMessage(
      senderMessage({ type: 'notice', title: 'Speed 1.5x' })
    )!
    const model = run([{ type: 'message', message, now: 0 }], playing(10))

    expect(tvView(model, 0).toast).toBe('Speed 1.5x')
  })

  it('says which subtitles it changed to', () => {
    const on = run(
      [{ type: 'subtitles', label: 'Español', now: 0 }],
      playing(10)
    )
    const off = run([{ type: 'subtitles', now: 0 }], playing(10))

    expect(tvView(on, 0).toast).toBe('Subtitles: Español')
    expect(tvView(off, 0).toast).toBe('Subtitles off')
  })

  it('offers the next episode at the end and Back closes the card', () => {
    const model = playing(1440)

    expect(tvView(model, 0).upNext).toMatchObject({ seconds: 10 })
    expect(reduceTv(model, key('Enter')).command).toEqual({ type: 'next' })
    const closed = run([key('GoBack')], model)
    expect(tvView(closed, 0).upNext).toBe(undefined)
  })

  it('only counts down: the end itself moves on', () => {
    const model = playing(1430)
    const late = reduceTv(model, { type: 'tick', now: 60_000 })

    expect(tvView(model, 0).upNext).toMatchObject({ seconds: 20 })
    expect(late.command).toBeUndefined()
  })

  it('tells the sender when the viewer turns the next one down', () => {
    const stayed = reduceTv(playing(1440), key('GoBack'))

    expect(stayed.command).toEqual({ type: 'stay' })
  })

  it('keeps asking about the order after the song ends', () => {
    const track = {
      title: 'Alumina',
      isVideo: true,
      next: { title: 'Pursuit', ask: 'order' as const },
    }
    const asked = run([player('playing', 1440), player('idle', 0, 9000)], {
      ...createTvModel(),
      track,
    })
    const later = run([player('idle', 0, 30_000)], asked)

    expect(tvView(later, 30_000).upNext).toMatchObject({ title: 'Pursuit' })
    expect(reduceTv(later, key('Enter', 30_000)).command).toEqual({
      type: 'next',
    })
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
          thumbnails: true,
        },
      })
    )!
    const model = run([{ type: 'message', message: ui, now: 0 }], playing(70))

    expect(tvView(model, 0)).toMatchObject({ showClock: false })
    expect(tvView(model, 0).skip).toBe(undefined)
  })

  it('only moves a mark with the arrows and seeks when OK confirms', () => {
    const first = reduceTv(playing(100), key('ArrowRight', 1000))
    const second = reduceTv(first.model, key('ArrowRight', 1200))

    expect([first.command, second.command]).toEqual([undefined, undefined])
    expect(tvView(second.model, 1500)).toMatchObject({
      screen: 'seeking',
      aimTo: 120,
      seekDelta: 20,
    })
    expect(reduceTv(second.model, key('Enter', 2000)).command).toEqual({
      type: 'seek',
      to: 120,
    })
  })

  it("counts the viewer's wait after the end", () => {
    const track = { title: 'A', isVideo: true, next: { title: 'B', wait: 5 } }
    const model = run([player('playing', 1440)], {
      ...createTvModel(),
      track,
    })
    const after = run([player('idle', 0, 10_000)], model)

    expect(tvView(model, 0).upNext).toMatchObject({ seconds: 15 })
    expect(tvView(after, 12_000).upNext).toMatchObject({ seconds: 3 })
  })

  it.each(['ArrowUp', 'ArrowDown'])('drops the mark and the bar on %s', (k) => {
    const marked = run([key('ArrowRight', 1000)], playing(100))
    const closed = reduceTv(marked, key(k, 1200))

    expect(closed.command).toBeUndefined()
    expect(tvView(closed.model, 1300)).toMatchObject({
      screen: 'watching',
      showInfo: false,
    })
  })

  it('shows the bar of a new song for a moment only', () => {
    const song = parseSenderMessage(
      senderMessage({
        type: 'track',
        track: { title: 'Alumina', isVideo: false },
      })
    )!
    const model = run([
      { type: 'message', message: song, now: 1000 },
      player('playing', 3, 1000),
    ])

    expect(tvView(model, 2000).showInfo).toBe(true)
    expect(tvView(model, 20_000).showInfo).toBe(false)
  })

  it('drops the mark on Back or when nobody confirms it', () => {
    const marked = run([key('ArrowLeft', 1000)], playing(100))
    const back = reduceTv(marked, key('GoBack', 2000))

    expect(back.command).toBeUndefined()
    expect(tvView(back.model, 2000).screen).toBe('watching')
    expect(tvView(marked, 20_000).screen).toBe('watching')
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

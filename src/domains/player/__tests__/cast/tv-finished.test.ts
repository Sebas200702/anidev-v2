import {
  createTvModel,
  reduceTv,
  tvView,
  type TvEvent,
  type TvModel,
} from '@player/cast/tv-screen'
import { describe, expect, it } from 'vitest'

const watching = (wait = 0, ask?: 'play'): TvModel => ({
  ...createTvModel(),
  state: 'playing',
  duration: 100,
  position: 99,
  nextAt: 1000,
  track: {
    title: 'Old',
    isVideo: true,
    next: { title: 'New work', wait, ask },
  },
})

const run = (model: TvModel, ...events: TvEvent[]) =>
  events.reduce((current, event) => reduceTv(current, event).model, model)

/** What a finished receiver says of itself: paused, back at the start. */
const rewound = (now: number): TvEvent => ({
  type: 'player',
  state: 'paused',
  position: 0,
  duration: 100,
  now,
})

describe('a video that finished on the TV', () => {
  it('shows what comes at once, not its own start', () => {
    const model = run(watching(), { type: 'ended', now: 2000 }, rewound(2100))

    expect(model.position).toBe(100)
    expect(model.switching).toMatchObject({ to: 'item', title: 'New work' })
    expect(tvView(model, 2100).switching).toBe('item')
  })

  it('counts the wait of the viewer before saying so', () => {
    const ended = run(watching(3), { type: 'ended', now: 2000 }, rewound(2100))
    const due = run(ended, { type: 'tick', now: 5100 })

    expect(ended.switching).toBeUndefined()
    expect(ended.nextAt).toBe(5000)
    expect(due.switching).toMatchObject({ to: 'item' })
  })

  it('keeps the question of a card that waits for OK', () => {
    const model = run(watching(0, 'play'), { type: 'ended', now: 2000 })

    expect(model.switching).toBeUndefined()
    expect(model.nextAt).toBeDefined()
  })

  it('stays on its end when the card was cancelled', () => {
    const cancelled = { ...watching(), nextAt: undefined, isNextDone: true }
    const model = run(cancelled, { type: 'ended', now: 2000 }, rewound(2100))

    expect(model.switching).toBeUndefined()
    expect(model.position).toBe(100)
  })

  it('goes on again when it is played again', () => {
    const replayed = run(watching(), { type: 'ended', now: 2000 }, {
      ...rewound(2100),
      state: 'playing',
    } as TvEvent)

    expect(replayed.position).toBe(0)
  })
})

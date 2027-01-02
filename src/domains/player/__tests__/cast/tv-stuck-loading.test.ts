import { createTvModel, reduceTv, type TvModel } from '@player/cast/tv-screen'
import { describe, expect, it } from 'vitest'

const playing = (model: TvModel) =>
  reduceTv(model, {
    type: 'player',
    state: 'playing',
    position: 2,
    duration: 100,
    now: 1000,
  }).model

describe('a screen of waiting asked for after the new media came', () => {
  it('leaves once that media plays', () => {
    const switching = { to: 'video' as const }

    expect(playing({ ...createTvModel(), switching }).switching).toBeUndefined()
  })

  it('stays while the next title has not loaded', () => {
    const switching = { to: 'item' as const, title: 'Next' }

    expect(playing({ ...createTvModel(), switching }).switching).toEqual(
      switching
    )
  })
})

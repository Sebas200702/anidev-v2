import { createTvModel, reduceTv, tvView } from '@player/cast/tv-screen'
import { describe, expect, it } from 'vitest'

const opened = reduceTv(createTvModel(), {
  type: 'message',
  message: { v: 1, type: 'track', track: { title: 'Song', isVideo: false } },
  now: 1000,
} as never).model

const playing = { ...opened, state: 'playing' as const }

describe('a song just opened on the TV', () => {
  it('is presented for a moment, though it loads at once', () => {
    expect(tvView(playing, 2000).isIntro).toBe(true)
    expect(tvView(playing, 6000).isIntro).toBe(false)
  })

  it('stays presented while it loads', () => {
    const loading = { ...opened, state: 'loading' as const }

    expect(tvView(loading, 30_000).isIntro).toBe(true)
  })
})

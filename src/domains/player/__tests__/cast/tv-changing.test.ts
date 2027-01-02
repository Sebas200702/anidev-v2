import { senderMessage } from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import {
  createTvModel,
  reduceTv,
  tvView,
  type TvModel,
} from '@player/cast/tv-screen'
import { describe, expect, it } from 'vitest'

const ok = { type: 'key' as const, key: 'Enter', now: 1000 }

const offered: TvModel = {
  ...createTvModel(),
  state: 'playing',
  duration: 100,
  position: 95,
  nextAt: 6000,
  track: {
    title: 'Old',
    isVideo: false,
    next: {
      title: 'New work',
      artworkUrl: '/media/anime/1/poster/large',
      detail: { line: 'Episode 2 · Series', score: 8 },
    },
  },
}

describe('Play now on the TV', () => {
  it('shows what is coming at once', () => {
    const { model, command } = reduceTv(offered, ok)

    expect(command).toEqual({ type: 'next' })
    expect(model.switching).toMatchObject({
      to: 'item',
      title: 'New work',
      coverUrl: '/media/anime/1/poster/large',
      detail: { line: 'Episode 2 · Series', score: 8 },
    })
    expect(tvView(model, 1000).switching).toBe('item')
  })

  it('keeps it until the new media plays', () => {
    const asked = reduceTv(offered, ok).model
    const loaded = reduceTv(asked, { type: 'load', isPage: false }).model
    const playing = reduceTv(loaded, {
      type: 'player',
      state: 'playing',
      position: 0,
      duration: 90,
      now: 2000,
    }).model

    expect(loaded.switching).toBeDefined()
    expect(playing.switching).toBeUndefined()
  })

  it('leaves for a chapter, which never plays', () => {
    const asked = reduceTv(offered, ok).model
    const message = parseSenderMessage(
      senderMessage({
        type: 'chapter',
        chapter: {
          title: 'Manga',
          number: 1,
          page: 0,
          total: 0,
          isRtl: true,
          languages: [],
        },
      })
    )!
    const read = reduceTv(asked, { type: 'message', message, now: 2000 })

    expect(read.model.switching).toBeUndefined()
  })

  it('does not wait for good for a sender that never answers', () => {
    const asked = reduceTv(offered, ok).model
    const late = reduceTv(asked, { type: 'tick', now: 1000 + 61_000 }).model

    expect(late.switching).toBeUndefined()
  })
})

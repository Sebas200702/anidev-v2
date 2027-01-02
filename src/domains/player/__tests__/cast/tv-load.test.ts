import { createTvModel, reduceTv } from '@player/cast/tv-screen'
import { describe, expect, it } from 'vitest'

const chapter = { title: 'Berserk', isRtl: true, page: 1, total: 20 }
const reading = () => ({ ...createTvModel(), chapter })

const track = { title: 'Alumina', isVideo: true }
const after = (model: ReturnType<typeof createTvModel>, now: number) =>
  reduceTv(model, {
    type: 'player',
    state: 'idle',
    position: 0,
    duration: 0,
    now,
  }).model

describe('a song that finished', () => {
  it('stays while the next one may still come, then leaves', () => {
    const idle = after({ ...createTvModel(), track }, 1000)
    expect(after(idle, 3000).track).toEqual(track)
    expect(after(idle, 7000).track).toBeUndefined()
  })

  it('does not count the time against the song that comes', () => {
    const idle = after({ ...createTvModel(), track }, 1000)
    const next = reduceTv(idle, {
      type: 'message',
      message: { v: 1, type: 'track', track: { ...track, title: 'Billy' } },
      now: 8000,
    } as never).model
    expect(after(next, 8200).track?.title).toBe('Billy')
  })
})

describe('what a load leaves on the TV', () => {
  it('drops the chapter when a video or a song loads', () => {
    const { model } = reduceTv(reading(), { type: 'load', isPage: false })
    expect(model.chapter).toBeUndefined()
  })

  it('keeps it while its pages load', () => {
    const { model } = reduceTv(reading(), { type: 'load', isPage: true })
    expect(model.chapter).toEqual(chapter)
  })
})

import { describe, expect, it } from 'vitest'

import { publishMangaTv, turnMangaTv } from '@player/cast/manga-tv'
import { senderMessage, type SenderDraft } from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import { createTvModel, reduceTv, type TvModel } from '@player/cast/tv-screen'

const say = (model: TvModel, draft: SenderDraft) =>
  reduceTv(model, {
    type: 'message',
    message: parseSenderMessage(senderMessage(draft))!,
    now: 0,
  }).model
const press = (model: TvModel, key: string) =>
  reduceTv(model, { type: 'key', key, now: 0 })

const chapter = {
  title: 'Sousou no Frieren',
  number: 146,
  isRtl: true,
  page: 19,
  total: 19,
  pageUrl: '/api/manga/image/a',
  nextNumber: 147,
}

describe('TV music and manga', () => {
  it('replaces what it described when the kind changes', () => {
    const song = say(createTvModel(), {
      type: 'episode',
      episode: { seriesTitle: 'Frieren' },
    })
    const next = say(song, {
      type: 'track',
      track: { title: 'Yuusha', isVideo: false },
    })

    expect(next.episode).toBeUndefined()
    expect(say(next, { type: 'chapter', chapter }).track).toBeUndefined()
  })

  it('leaves the queue alone with up and down', () => {
    const model = say(createTvModel(), {
      type: 'track',
      track: { title: 'Yuusha', isVideo: false },
    })
    const playing = { ...model, state: 'playing' as const, duration: 100 }

    expect(press(playing, 'ArrowDown').command).toBeUndefined()
    expect(press(playing, 'ArrowUp').command).toBeUndefined()
  })

  it('turns pages in the reading direction and offers the next chapter', () => {
    const model = say(createTvModel(), { type: 'chapter', chapter })

    expect(press(model, 'ArrowRight').command).toEqual({
      type: 'page',
      to: 'previous',
    })
    const ended = press(model, 'ArrowLeft')
    expect(ended.command).toBeUndefined()
    expect(ended.model.isEndShown).toBe(true)
    expect(press(ended.model, 'Enter').command).toEqual({
      type: 'page',
      to: 'chapter',
    })
    expect(press(ended.model, 'Escape').model.isEndShown).toBe(false)
  })

  it('stops casting with back when there is nothing to go on with', () => {
    const latest = say(createTvModel(), {
      type: 'chapter',
      chapter: { ...chapter, nextNumber: undefined },
    })
    const ended = press(latest, 'ArrowLeft').model

    expect(press(ended, 'Escape').command).toEqual({ type: 'stop' })
    expect(press(ended, 'Enter').model.isEndShown).toBe(false)

    const broken = say(createTvModel(), {
      type: 'chapter',
      chapter: { ...chapter, problem: 'No source' },
    })
    expect(press(broken, 'Escape').command).toEqual({ type: 'stop' })
    expect(press(broken, 'ArrowLeft').command).toBeUndefined()
  })

  it('asks for what is queued at the end, whatever it is', () => {
    const queued = say(createTvModel(), {
      type: 'chapter',
      chapter: { ...chapter, nextNumber: undefined, nextTitle: 'Yuusha' },
    })
    const ended = press(queued, 'ArrowLeft').model

    expect(press(ended, 'Enter').command).toEqual({
      type: 'page',
      to: 'chapter',
    })
  })

  it('hands a page turn of the TV to the reader', () => {
    const turns: string[] = []
    const stop = publishMangaTv(undefined, (to) => turns.push(to))
    turnMangaTv('next')
    stop()
    turnMangaTv('next')

    expect(turns).toEqual(['next'])
  })
})

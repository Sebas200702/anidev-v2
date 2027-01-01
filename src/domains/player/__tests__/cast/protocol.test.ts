import { describe, expect, it } from 'vitest'

import {
  CAST_NAMESPACE,
  DEFAULT_TV_UI,
  parseReceiverMessage,
  senderMessage,
} from '@player/cast/protocol'
import { parseSenderMessage } from '@player/cast/protocol/parse-sender'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'

describe('cast protocol', () => {
  it('uses the AniDev namespace', () => {
    expect(CAST_NAMESPACE).toBe('urn:x-cast:app.anidev.player')
  })

  it('round trips the TV interface and the whole subtitle style', () => {
    const ui = senderMessage({ type: 'ui', ui: DEFAULT_TV_UI })
    const style = senderMessage({
      type: 'subtitle-style',
      style: DEFAULT_SUBTITLE_STYLE,
    })

    expect(parseSenderMessage(ui)).toEqual(ui)
    expect(parseSenderMessage(JSON.stringify(style))).toEqual(style)
  })

  it('accepts an episode with only a series title', () => {
    const message = senderMessage({
      type: 'episode',
      episode: { seriesTitle: 'Frieren' },
    })

    expect(parseSenderMessage(message)).toMatchObject({
      episode: { seriesTitle: 'Frieren', genres: [] },
    })
  })

  it('drops another version, unknown types and broken payloads', () => {
    expect(parseSenderMessage({ v: 2, type: 'ui', ui: DEFAULT_TV_UI })).toBe(
      undefined
    )
    expect(parseSenderMessage({ v: 1, type: 'enhance' })).toBe(undefined)
    expect(parseSenderMessage('not json')).toBe(undefined)
    expect(
      parseSenderMessage({
        v: 1,
        type: 'ui',
        ui: { ...DEFAULT_TV_UI, accent: 'red;}' },
      })
    ).toBe(undefined)
  })

  it('refuses artwork that is not https or a site path', () => {
    const message = senderMessage({
      type: 'episode',
      episode: { seriesTitle: 'x', artworkUrl: 'javascript:alert(1)' },
    })

    expect(parseSenderMessage(message)).toBe(undefined)
  })

  it('reads the state the TV reports', () => {
    const state = {
      v: 1,
      type: 'state',
      state: 'paused',
      position: 12,
      duration: 1450,
    }

    expect(parseReceiverMessage(state)).toEqual(state)
    expect(parseReceiverMessage(JSON.stringify(state))).toEqual(state)
    for (const wrong of [
      { state: 'asleep' },
      { position: -1 },
      { duration: 'long' },
      { v: 2 },
      { type: 'stop' },
    ])
      expect(parseReceiverMessage({ ...state, ...wrong })).toBeUndefined()
    expect(parseReceiverMessage(null)).toBeUndefined()
    expect(parseReceiverMessage('not json')).toBeUndefined()
  })

  it('reads the TV asking for the next episode', () => {
    expect(parseReceiverMessage({ v: 1, type: 'next' })).toEqual({
      v: 1,
      type: 'next',
    })
  })
})

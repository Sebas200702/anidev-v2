/**
 * The viewer's speed survives loads of the music engine (S14).
 *
 * @module domains/player/__tests__/engines/audio-rate
 */
import { createAudioEngine } from '@player/engines/audio'
import type { MusicItem } from '@player/types'
import { describe, expect, it } from 'vitest'
import { FakeAudio, FakeContext } from '@player/__tests__/helpers/audio'

const item = (musicId: number): MusicItem => ({
  uid: `u${musicId}`,
  kind: 'music',
  resourceId: `music:${musicId}`,
  title: 'Yuusha',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId, mode: 'audio' },
})

describe('audio engine speed', () => {
  it('keeps 1.5x when the next track loads', async () => {
    const audio = new FakeAudio()
    let created = 0
    const engine = createAudioEngine({
      createAudio: () =>
        (created++ === 0
          ? audio
          : new FakeAudio()) as unknown as HTMLAudioElement,
      createContext: () => new FakeContext() as unknown as AudioContext,
    })
    engine.setRate(1.5)
    for (const id of [7, 8]) {
      const pending = engine.load(item(id), {
        signal: new AbortController().signal,
      })
      audio.emit('loadedmetadata')
      audio.emit('canplay')
      await pending
      expect(audio.playbackRate).toBe(1.5)
    }
  })
})

import { createAudioEngine } from '@player/engines/audio'
import type { MusicItem } from '@player/types'
import { FakeAudio, FakeContext } from './audio'

/** Audio-mode music item for track 7. */
export const musicItem: MusicItem = {
  uid: 'u1',
  kind: 'music',
  resourceId: 'music:7',
  title: 'Yuusha',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { musicId: 7, mode: 'audio' },
}

/** The same track as a video-mode item, with extra payload fields. */
export const videoItem = (extra: Partial<MusicItem['payload']> = {}) => ({
  ...musicItem,
  payload: { ...musicItem.payload, mode: 'video' as const, ...extra },
})

/** Fires the events that make an element playable. */
export const makeReady = (element: FakeAudio) => {
  element.emit('loadedmetadata')
  element.emit('canplay')
}

/** A music engine over fake audio, video and audio-context objects. */
export const createMusicRig = () => {
  const audio = new FakeAudio()
  const video = new FakeAudio()
  const context = new FakeContext()
  const engine = createAudioEngine({
    createAudio: () => audio as unknown as HTMLAudioElement,
    createVideo: () => video as unknown as HTMLVideoElement,
    createContext: () => context as unknown as AudioContext,
  })
  const loadItem = async (target: MusicItem = musicItem) => {
    const pending = engine.load(target, {
      signal: new AbortController().signal,
    })
    makeReady(target.payload.mode === 'video' ? video : audio)
    await pending
  }
  return { engine, audio, video, context, loadItem }
}

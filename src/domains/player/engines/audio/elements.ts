/**
 * The two media elements of the music engine.
 *
 * @module domains/player/engines/audio/elements
 * @remarks
 * `<audio>` exists from the start; the native `<video>` is created the first
 * time video mode is needed. Both are attached to the shell's surface once
 * and never re-parented; the inactive one is hidden.
 */
import { backOnceItPaints, createVideoElement } from './helpers'
import type { EventHub } from './events'

/** Injection points, replaced by fakes in tests. */
export interface ElementFactories {
  createAudio?: () => HTMLAudioElement
  createVideo?: () => HTMLVideoElement
}

/** Handle over the audio and video elements. */
export interface MusicElements {
  readonly audio: HTMLAudioElement
  getActive(): HTMLMediaElement
  /** The video element, once created. */
  getVideo(): HTMLVideoElement | undefined
  /** Video element (created on first use) or the audio one. */
  get(mode: 'audio' | 'video'): HTMLMediaElement
  /** Makes `element` the active one and hides the other. */
  activate(element: HTMLMediaElement): void
  attach(surface: HTMLElement): void
  /** `true` while element events are held back (a source reloads in place). */
  isFrozen: boolean
  /** Releases both elements. */
  release(): void
}

/** Creates the elements and binds them to `hub`. */
export const createMusicElements = (
  factories: ElementFactories,
  hub: EventHub
): MusicElements => {
  const audio = (factories.createAudio ?? (() => new Audio()))()
  audio.preload = 'auto'
  audio.hidden = true
  let video: HTMLVideoElement | undefined
  let surface: HTMLElement | undefined
  let active: HTMLMediaElement = audio

  const elements: MusicElements = {
    audio,
    isFrozen: false,
    getActive: () => active,
    getVideo: () => video,
    get(mode) {
      if (mode === 'audio') return audio
      if (!video) {
        video = (factories.createVideo ?? createVideoElement)()
        video.preload = 'auto'
        video.hidden = true
        hub.bind(video, () => active === video && !elements.isFrozen, 'video')
        backOnceItPaints(video)
        if (surface) surface.append(video)
      }
      return video
    },
    activate(element) {
      active = element
      audio.hidden = true
      if (video) video.hidden = element !== video
    },
    attach(target) {
      surface = target
      if (audio.parentNode !== target) target.append(audio)
      if (video && video.parentNode !== target) target.append(video)
    },
    release() {
      for (const element of [audio, video]) {
        if (!element) continue
        element.pause()
        element.removeAttribute('src')
        element.load()
        element.remove()
      }
    },
  }
  hub.bind(audio, () => active === audio && !elements.isFrozen)
  return elements
}

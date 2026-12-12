import { vi } from 'vitest'
import type {
  FrameHandle,
  InboundMessage,
  YouTubeEnvironment,
} from '@player/engines/youtube'
import type { TrailerItem } from '@player/types'

/** Trailer item for `youtubeId`. */
export const makeTrailer = (
  youtubeId = 'dQw4w9WgXcQ',
  startSeconds?: number
): TrailerItem => ({
  uid: 'u1',
  kind: 'trailer',
  resourceId: `trailer:${youtubeId}`,
  title: 'Trailer',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { youtubeId, startSeconds },
})

/** Fake iframe window, frame and window-message bus. */
export const createFakeYouTube = () => {
  const posted: Array<{ func?: string; args?: unknown[]; event: string }> = []
  const contentWindow = {
    postMessage: vi.fn((message: string, origin: string) => {
      if (origin !== 'https://www.youtube-nocookie.com') {
        throw new Error(`wrong target origin ${origin}`)
      }
      posted.push(JSON.parse(message))
    }),
  }
  let loadCallback: (() => void) | undefined
  let handler: ((message: InboundMessage) => void) | undefined
  const frame: FrameHandle = {
    contentWindow,
    onLoad: (callback) => {
      loadCallback = callback
    },
    remove: vi.fn(),
  }
  const createFrame = vi.fn((_src: string, _surface: HTMLElement) => frame)
  const environment: YouTubeEnvironment = {
    origin: 'https://anidev.test',
    createFrame,
    listen: (next) => {
      handler = next
      return () => {
        handler = undefined
      }
    },
  }
  return {
    environment,
    frame,
    createFrame,
    posted,
    commands: () => posted.filter((entry) => entry.event === 'command'),
    isListening: () => handler !== undefined,
    load: () => loadCallback?.(),
    /** Delivers a message as if the embed sent it. */
    receive: (data: unknown, overrides: Partial<InboundMessage> = {}) =>
      handler?.({
        origin: 'https://www.youtube-nocookie.com',
        source: contentWindow,
        data: JSON.stringify(data),
        ...overrides,
      }),
  }
}

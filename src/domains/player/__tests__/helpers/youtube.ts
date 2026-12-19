import { YouTubeEngine } from '@player/engines/youtube'
import type { EngineEvent, TrailerItem } from '@player/types'
import { vi } from 'vitest'
import type {
  FrameHandle,
  InboundMessage,
  YouTubeEnvironment,
} from '@player/engines/youtube'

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

export const surface = {} as HTMLElement
export const signal = new AbortController().signal

/** Engine over a fake embed, loaded with `item` and recording its events. */
export const setupYouTubeEngine = async (item = makeTrailer()) => {
  const fake = createFakeYouTube()
  const engine = new YouTubeEngine(fake.environment)
  const events: EngineEvent[] = []
  engine.subscribe((event) => events.push(event))
  engine.attach(surface)
  await engine.load(item, { signal })
  return { fake, engine, events }
}

export type YouTubeContext = Awaited<ReturnType<typeof setupYouTubeEngine>>

/** Plays, completes the embed handshake and clears recorded traffic. */
export const startPlaying = async (): Promise<YouTubeContext> => {
  const ctx = await setupYouTubeEngine()
  const playing = ctx.engine.play()
  ctx.fake.load()
  ctx.fake.receive({ event: 'onReady' })
  await playing
  ctx.fake.posted.length = 0
  ctx.events.length = 0
  return ctx
}

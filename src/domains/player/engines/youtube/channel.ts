/**
 * Validated `postMessage` channel to the YouTube iframe.
 *
 * @module domains/player/engines/youtube/channel
 * @remarks
 * Commands sent before `onReady` are queued and flushed in order. Inbound
 * messages are dropped unless `origin` is YouTube's and `source` is the
 * iframe's own window.
 */
import { YOUTUBE_ORIGIN } from './constants'
import { buildCommand, buildListening, parseMessage } from './protocol'
import type { FrameHandle, YouTubeEnvironment, YouTubeMessage } from './types'

/** One iframe plus its message plumbing. */
export class FrameChannel {
  /** Resolves when the embed reports ready, or when the channel closes. */
  readonly whenReady: Promise<void>
  private ready = false
  private resolveReady!: () => void
  private pending: string[] = []
  private readonly unlisten: () => void
  private readonly frame: FrameHandle

  /**
   * @param environment - Browser bindings.
   * @param src - Embed URL.
   * @param surface - Element the iframe is appended to.
   * @param onMessage - Receives only validated, decoded messages.
   */
  constructor(
    environment: YouTubeEnvironment,
    src: string,
    surface: HTMLElement,
    onMessage: (message: YouTubeMessage) => void
  ) {
    this.whenReady = new Promise((resolve) => {
      this.resolveReady = resolve
    })
    this.unlisten = environment.listen(({ origin, source, data }) => {
      if (origin !== YOUTUBE_ORIGIN || source !== this.frame.contentWindow)
        return
      const message = parseMessage(data)
      if (message) onMessage(message)
    })
    this.frame = environment.createFrame(src, surface)
    this.frame.onLoad(() => this.post(buildListening()))
  }

  get isReady(): boolean {
    return this.ready
  }

  /** Sends a command now, or queues it until the embed is ready. */
  send(func: string, args?: unknown[]): void {
    const message = buildCommand(func, args)
    if (this.ready) this.post(message)
    else this.pending.push(message)
  }

  /** Marks the embed ready and flushes queued commands. */
  markReady(): void {
    this.ready = true
    for (const message of this.pending) this.post(message)
    this.pending = []
    this.resolveReady()
  }

  close(): void {
    this.unlisten()
    this.frame.remove()
    this.resolveReady()
  }

  private post(message: string): void {
    this.frame.contentWindow?.postMessage(message, YOUTUBE_ORIGIN)
  }
}

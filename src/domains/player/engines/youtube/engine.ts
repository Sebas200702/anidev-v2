/**
 * Trailer engine: a hidden YouTube nocookie iframe driven by `postMessage`.
 *
 * @module domains/player/engines/youtube/engine
 * @remarks
 * The iframe exists only after the first `play()`; `iframe_api` is never
 * loaded, commands and state travel through raw `postMessage`.
 */
import type {
  EngineCapabilities,
  EngineEvent,
  EngineLoadOptions,
  EngineSnapshot,
  MediaEngine,
  TrailerItem,
} from '@player/types'
import { TRAILER_ERROR_EVENT, YOUTUBE_CAPABILITIES } from './constants'
import { applyCaptions } from './captions'
import { EngineEmitter } from './emitter'
import { FrameChannel } from './channel'
import { buildEmbedUrl } from './embed'
import { applyInfo, createLoadedSnapshot, EMPTY_SNAPSHOT } from './snapshot'
import { VolumeControl } from './volume'
import type { YouTubeEnvironment, YouTubeMessage } from './types'

/** {@link MediaEngine} for YouTube trailers. */
export class YouTubeEngine implements MediaEngine<TrailerItem> {
  readonly kind = 'trailer'
  readonly capabilities: EngineCapabilities = YOUTUBE_CAPABILITIES

  private item?: TrailerItem
  private surface?: HTMLElement
  private channel?: FrameChannel
  private readonly volume = new VolumeControl(
    (func, args) => this.send(func, args),
    () => this.getScale()
  )
  private rate = 1
  private readonly send = (func: string, args?: unknown[]) =>
    this.channel?.send(func, args)
  private startAt = 0
  private snapshot: EngineSnapshot = EMPTY_SNAPSHOT
  private readonly events = new EngineEmitter()

  /**
   * @param environment - Browser bindings; injected by tests.
   * @param getScale - Trailer volume of the preferences, 0-1 (see
   * {@link VolumeControl}).
   */
  constructor(
    private readonly environment: YouTubeEnvironment,
    private readonly getScale: () => number = () => 1
  ) {}

  /** Sends the volume again, after the preferences changed it. */
  refreshVolume(): void {
    if (this.volume.isCustom) this.volume.set(this.volume.current)
  }

  async load(item: TrailerItem, options: EngineLoadOptions): Promise<void> {
    this.teardown()
    if (options.signal.aborted) return
    this.item = item
    // A resume position wins; 0 means "from the start", so the link time applies.
    this.startAt = options.startAt || item.payload.startSeconds || 0
    this.snapshot = createLoadedSnapshot(item, this.startAt)
  }

  play(): Promise<void> {
    if (!this.item) return Promise.resolve()
    this.channel ??= this.createChannel(this.item)
    this.send('playVideo')
    return this.channel?.whenReady ?? Promise.resolve()
  }

  pause(): void {
    this.send('pauseVideo')
  }

  seek(seconds: number): void {
    this.startAt = seconds
    this.update({ position: seconds })
    this.send('seekTo', [seconds, true])
  }

  setVolume(volume: number): void {
    this.volume.set(volume)
  }

  setRate(rate: number): void {
    this.rate = rate
    this.send('setPlaybackRate', [rate])
  }

  setCaptions(languageCode: string | null): void {
    this.snapshot = applyCaptions(this.send, this.snapshot, languageCode)
    this.events.emit({ type: 'infochange' })
  }

  fadeTo(volume: number, durationMs: number): void {
    this.volume.fadeTo(volume, durationMs)
  }

  getSnapshot(): EngineSnapshot {
    return this.snapshot
  }

  subscribe(listener: (event: EngineEvent) => void): () => void {
    return this.events.subscribe(listener)
  }

  attach(surface: HTMLElement): void {
    this.surface = surface
  }

  destroy(): void {
    this.teardown()
    this.events.clear()
    this.item = undefined
  }

  private createChannel({ payload }: TrailerItem): FrameChannel | undefined {
    if (!this.surface) return undefined
    const { origin } = this.environment
    const src = buildEmbedUrl(payload.youtubeId, origin, this.startAt)
    this.channel = new FrameChannel(this.environment, src, this.surface, (m) =>
      this.receive(m)
    )
    if (this.volume.isCustom) this.volume.set(this.volume.current)
    if (this.rate !== 1) this.setRate(this.rate)
    this.update({ status: 'loading' })
    return this.channel
  }

  private receive(message: YouTubeMessage): void {
    if (message.type === 'ready') {
      this.channel?.markReady()
      this.events.emit({ type: 'ready' })
      return
    }
    if (message.type === 'info') {
      const { snapshot, events } = applyInfo(this.snapshot, message.info)
      this.snapshot = snapshot
      for (const event of events) this.events.emit(event)
      return
    }
    this.update({ status: 'error', error: TRAILER_ERROR_EVENT.message })
    this.events.emit(TRAILER_ERROR_EVENT)
  }

  private update(patch: Partial<EngineSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch }
  }

  private teardown(): void {
    this.volume.stop()
    this.channel?.close()
    this.channel = undefined
    this.volume.resetMute()
    this.snapshot = EMPTY_SNAPSHOT
  }
}

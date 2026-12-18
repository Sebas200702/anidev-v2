/**
 * Volume and mute state mapped to embed commands.
 *
 * @module domains/player/engines/youtube/volume
 */
import { YOUTUBE_MAX_VOLUME } from './constants'
import { startFade } from './fade'

/** Tracks the chosen volume and sends the matching embed commands. */
export class VolumeControl {
  private level = 1
  private muted = false
  private cancelFade?: () => void

  /**
   * @param send - Sends a command to the embed (queued until ready).
   * @param getScale - What the preferences multiply the volume by, 0-1: the
   * embed cannot be boosted, so a boost stops at its full volume.
   */
  constructor(
    private readonly send: (func: string, args?: unknown[]) => void,
    private readonly getScale: () => number = () => 1
  ) {}

  /** Last chosen volume, 0-1. */
  get current(): number {
    return this.level
  }

  /** `true` once the volume is not the embed's default full one. */
  get isCustom(): boolean {
    return this.level !== 1 || this.getScale() !== 1
  }

  /** Sets the volume (0-1); zero also mutes, anything above unmutes. */
  set(volume: number): void {
    this.level = volume
    if (volume > 0 && this.muted) this.send('unMute')
    this.send('setVolume', [
      Math.round(volume * this.getScale() * YOUTUBE_MAX_VOLUME),
    ])
    if (volume <= 0 && !this.muted) this.send('mute')
    this.muted = volume <= 0
  }

  /** Reaches `volume` in stepped `setVolume` calls over `durationMs`. */
  fadeTo(volume: number, durationMs: number): void {
    this.cancelFade?.()
    this.cancelFade = startFade(this.level, volume, durationMs, (next) =>
      this.set(next)
    )
  }

  /** Stops a running fade. */
  stop(): void {
    this.cancelFade?.()
  }

  /** Forgets the mute flag after the embed is replaced. */
  resetMute(): void {
    this.muted = false
  }
}

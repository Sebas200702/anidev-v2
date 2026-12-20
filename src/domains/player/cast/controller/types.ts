/**
 * Types of the cast controller.
 *
 * @module domains/player/cast/controller/types
 */
import type { CastTarget, MediaKind } from '@player/types'
import type { StoreApi } from 'zustand/vanilla'
import type {
  CastBackend,
  CastChange,
  CastControl,
  CastState,
} from '@player/cast/types'

/** What the controller tells the engine decorator. */
export type CastControllerEvent =
  | { type: CastChange }
  /** A page-driven session began and the receiver holds the media. */
  | { type: 'start' }
  /** A page-driven session ended, where the receiver stopped. */
  | { type: 'end'; position: number; wasPlaying: boolean }

/** Where an engine's castable media comes from. */
export type CastSource = () => CastTarget | undefined

/** Options of {@link createCastController}. */
export interface CastControllerOptions {
  backends?: CastBackend[]
  /** Kind of the item playing now; selects which engine is castable. */
  getKind?: () => MediaKind | undefined
}

/** Handle returned by {@link createCastController}. */
export interface CastController {
  readonly store: StoreApi<CastState>
  /** The page-driven session, `undefined` when the browser drives or idle. */
  readonly control: CastControl | undefined
  /**
   * Sets where the castable media of `kind` comes from (`undefined` clears
   * it). With `keep`, a source already bound stays: a warm engine must not
   * take the slot from the one that owns the TV.
   */
  bind(
    kind: MediaKind,
    source: CastSource | undefined,
    options?: { keep?: boolean }
  ): void
  /** `true` while `source` is the one bound for `kind`. */
  isBound(kind: MediaKind, source: CastSource): boolean
  /**
   * Clears the source of `kind` only while it is still `source` (a retired
   * engine must not unbind the one that replaced it).
   *
   * @returns `true` when the source was the bound one
   */
  unbind(kind: MediaKind, source: CastSource): boolean
  /** Starts watching targets for the current media; cheap when unchanged. */
  refresh(): void
  /** Ends the page-driven session, if any. */
  stop(): void
  /** Opens the device picker, or ends the session when one is running. */
  toggle(): Promise<void>
  subscribe(listener: (event: CastControllerEvent) => void): () => void
}

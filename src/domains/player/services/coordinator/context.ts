/**
 * Shared mutable state and store helpers of one coordinator.
 *
 * @module domains/player/services/coordinator/context
 * @remarks
 * The coordinator is split by responsibility (`events`, `lookahead`,
 * `activation`, `service`); they all read and write this one context object
 * instead of closing over each other's variables.
 */
import { dispatch } from '@player/commands'
import { playerStore } from '@player/stores/use-player-store/store'
import type {
  MediaEngine,
  MediaItem,
  PlaybackState,
  PlaybackStatus,
} from '@player/types'
import type { EngineRegistry } from '../engine-registry'
import { createCrossfader, type Crossfader, type Incoming } from './crossfade'
import { createExtras, type Extras } from './extras'
import { createGapless, type Gapless } from './gapless'

/** Collaborators of {@link createCoordinator}; defaults are the singletons. */
export interface CoordinatorDeps {
  registry: EngineRegistry
  /** Element that holds engine media elements (the shell's layer). */
  getSurface: () => HTMLElement | null
  store?: typeof playerStore
  send?: typeof dispatch
  /** Called once per activation when playback really starts. */
  logPlay?: (item: MediaItem) => void
  now?: () => number
}

/** Mutable state plus the helpers every coordinator module uses. */
export interface CoordinatorContext {
  registry: EngineRegistry
  getSurface: () => HTMLElement | null
  store: typeof playerStore
  send: typeof dispatch
  logPlay?: (item: MediaItem) => void
  now: () => number
  crossfader: Crossfader
  /** Sleep timer and A-B loop. */
  extras: Extras
  /** Gapless hand-over (crossfade 0). */
  gapless: Gapless
  engine: MediaEngine | undefined
  stopEngine: () => void
  abort: AbortController | undefined
  activeUid: string | undefined
  activeNonce: number
  preloadedUid: string | undefined
  errorStreak: number
  isSettling: boolean
  hasStarted: boolean
  crossfadeUid: string | undefined
  /** Incoming engine being warmed ahead of a crossfade. */
  warmed: { uid: string; engine: Promise<MediaEngine | undefined> } | undefined
  incoming: Incoming | undefined
  patch(change: Partial<PlaybackState>): void
  setStatus(status: PlaybackStatus): void
  effectiveVolume(): number
  syncPosition(): void
  markStarted(item: MediaItem): void
}

/** Creates the context for one coordinator. */
export const createContext = (deps: CoordinatorDeps): CoordinatorContext => {
  const store = deps.store ?? playerStore
  const now = deps.now ?? Date.now
  const context: CoordinatorContext = {
    registry: deps.registry,
    getSurface: deps.getSurface,
    store,
    send: deps.send ?? dispatch,
    logPlay: deps.logPlay,
    now,
    crossfader: createCrossfader({
      registry: deps.registry,
      getSurface: deps.getSurface,
      getVolume: () => context.effectiveVolume(),
    }),
    extras: undefined as unknown as Extras,
    gapless: undefined as unknown as Gapless,
    engine: undefined,
    stopEngine: () => {},
    abort: undefined,
    activeUid: undefined,
    activeNonce: -1,
    preloadedUid: undefined,
    errorStreak: 0,
    isSettling: false,
    hasStarted: false,
    crossfadeUid: undefined,
    warmed: undefined,
    incoming: undefined,
    patch(change) {
      store.setState((state) => ({
        playback: { ...state.playback, ...change },
      }))
    },
    setStatus(status) {
      if (store.getState().playback.status === status) return
      // Same patch, so `playing` never shows with the anchor of before a pause.
      const isMoving = status === 'playing' || status === 'paused'
      const snapshot = isMoving ? context.engine?.getSnapshot() : undefined
      context.patch({
        status,
        ...(snapshot
          ? { positionAt: { position: snapshot.position, wallClock: now() } }
          : {}),
      })
    },
    effectiveVolume() {
      const { prefs } = store.getState()
      return prefs.isMuted ? 0 : prefs.volume
    },
    syncPosition() {
      if (!context.engine) return
      const { position, duration } = context.engine.getSnapshot()
      context.patch({
        positionAt: { position, wallClock: now() },
        durationSeconds: duration > 0 ? duration : undefined,
      })
    },
    markStarted(item) {
      if (context.hasStarted) return
      context.hasStarted = true
      context.logPlay?.(item)
    },
  }
  context.extras = createExtras(context)
  context.gapless = createGapless(context)
  return context
}

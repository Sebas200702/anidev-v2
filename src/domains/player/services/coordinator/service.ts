/**
 * Playback coordinator: keeps the active engine in step with the queue.
 *
 * @module domains/player/services/coordinator/service
 * @remarks
 * - **Activation**: when the current uid changes (or the item must restart)
 *   it resolves the engine, loads from the saved position and plays unless the
 *   restored state is paused (see `activation.ts`).
 * - **Transitions**: hard cut, except music to music with a crossfade
 *   preference: a second engine starts the next track at zero gain and both
 *   gains ramp (see `crossfade.ts`). The next item is warmed when
 *   `remaining < max(crossfade + 10 s, 20 s)` (see `lookahead.ts`).
 * - **Errors**: a fatal engine error marks the item and stays on it; the queue
 *   never advances because of a failure (see `events.ts`).
 * The store is the source of truth for play/pause: surfaces write the status
 * (through the controls) and the coordinator drives the engine from it.
 */
import { getCurrentUid } from '@player/services/queue'
import type { PlayerState } from '@player/stores/use-player-store/types'
import type { ExtrasControls } from '@player/services/music-extras'
import type { PlaybackStatus } from '@player/types'
import { activate, adopt } from './activation'
import { type CoordinatorDeps, createContext } from './context'
import type { PlaybackControls } from './controls'
import { discardWarmed } from './lookahead'

export type { CoordinatorDeps } from './context'

/** Running coordinator. */
export interface Coordinator {
  controls: PlaybackControls
  /** Sleep timer commands. */
  extras: ExtrasControls
  /** Begins reacting to the store; returns the stop function. */
  start(): () => void
}

/** Creates a coordinator; nothing runs until `start()`. */
export const createCoordinator = (deps: CoordinatorDeps): Coordinator => {
  const ctx = createContext(deps)
  const { store, registry } = ctx

  const applyStatus = (status: PlaybackStatus) => {
    const { engine } = ctx
    if (!engine || ctx.isSettling) return
    const engineStatus = engine.getSnapshot().status
    if (status === 'playing' && engineStatus !== 'playing')
      engine.play().catch(() => ctx.setStatus('paused'))
    else if (status === 'paused' && engineStatus === 'playing') {
      engine.pause()
      ctx.crossfader.settle(engine)
      ctx.syncPosition()
    }
  }

  const syncItem = (state: PlayerState) => {
    const uid = getCurrentUid(state.queue)
    if (uid === undefined) {
      if (ctx.activeUid !== undefined) {
        // Closed: nothing may resume what is no longer on screen.
        ctx.abort?.abort()
        ctx.stopEngine()
        ctx.stopEngine = () => {}
        const { engine } = ctx
        engine?.pause()
        ctx.crossfader.dispose()
        ctx.engine = undefined
        ctx.activeUid = undefined
        if (engine) void registry.release(engine.kind)
      }
    } else if (uid !== ctx.activeUid) {
      const taken = ctx.incoming?.uid === uid ? ctx.incoming : undefined
      // A prepared engine nobody took over must not keep playing on its own.
      if (ctx.incoming && !taken) ctx.incoming.engine.destroy()
      ctx.incoming = undefined
      if (taken) adopt(ctx, taken, uid)
      else void activate(ctx, uid, false)
    } else if (state.queue.restartNonce !== ctx.activeNonce)
      void activate(ctx, uid, true)
  }

  const onState = (state: PlayerState, previous?: PlayerState) => {
    syncItem(state)
    if (!previous) return
    if (state.playback.status !== previous.playback.status)
      applyStatus(state.playback.status)
    const { prefs } = state
    if (
      prefs.volume !== previous.prefs.volume ||
      prefs.isMuted !== previous.prefs.isMuted
    )
      ctx.engine?.setVolume(ctx.effectiveVolume())
  }

  const controls: PlaybackControls = {
    play() {
      if (getCurrentUid(store.getState().queue) === undefined) return
      ctx.setStatus('playing')
    },
    pause: () => ctx.setStatus('paused'),
    toggle() {
      if (getCurrentUid(store.getState().queue) === undefined) return
      const { status } = store.getState().playback
      if (status === 'idle' || status === 'error') return
      if (status === 'ended') controls.seek(0)
      ctx.setStatus(
        status === 'paused' || status === 'ended' ? 'playing' : 'paused'
      )
    },
    seek(seconds) {
      ctx.engine?.seek(seconds)
      ctx.patch({ positionAt: { position: seconds, wallClock: ctx.now() } })
    },
    setVolume(volume) {
      store.setState((state) => ({ prefs: { ...state.prefs, volume } }))
    },
    setRate(rate) {
      ctx.engine?.setRate(rate)
      ctx.patch({ rate })
    },
    setCaptions: (languageCode) => ctx.engine?.setCaptions?.(languageCode),
    retry() {
      const uid = getCurrentUid(store.getState().queue)
      if (uid === undefined) return
      void activate(ctx, uid, false)
    },
  }

  return {
    controls,
    extras: ctx.extras,
    start() {
      const unsubscribe = store.subscribe(onState)
      onState(store.getState())
      return () => {
        unsubscribe()
        ctx.abort?.abort()
        ctx.stopEngine()
        ctx.crossfader.dispose()
        ctx.extras.dispose()
        ctx.gapless.reset()
        discardWarmed(ctx)
        void registry.destroyAll()
        ctx.engine = undefined
        ctx.activeUid = undefined
      }
    },
  }
}

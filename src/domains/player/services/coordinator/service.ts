/**
 * Playback coordinator: keeps the active engine in step with the queue.
 *
 * @module domains/player/services/coordinator/service
 * @remarks
 * - **Activation**: when the current uid changes (or the item must restart)
 *   it resolves the engine, loads from the saved position and plays unless the
 *   restored state is paused.
 * - **Transitions**: hard cut, except music to music with a crossfade
 *   preference: a second engine starts the next track at zero gain and both
 *   gains ramp (see `crossfade.ts`). The next item is warmed when
 *   `remaining < max(crossfade + 10 s, 20 s)`.
 * - **Errors**: a fatal engine error marks the item and skips it; after every
 *   item of the queue failed in a row it stops, so `repeat: all` cannot loop.
 * The store is the source of truth for play/pause: surfaces write the status
 * (through the controls) and the coordinator drives the engine from it.
 */
import { dispatch } from '@player/commands'
import type { PlayerState } from '@player/stores/use-player-store/types'
import { playerStore } from '@player/stores/use-player-store/store'
import { getCurrentUid } from '@player/services/queue'
import type {
  EngineEvent,
  MediaEngine,
  MediaItem,
  PlaybackState,
  PlaybackStatus,
} from '@player/types'
import { getPositionAt } from '@player/utils/playback-position'
import type { EngineRegistry } from '../engine-registry'
import type { PlaybackControls } from './controls'
import { createCrossfader, type Incoming } from './crossfade'
import { pickDetails } from './details'
import {
  getCrossfadeSeconds,
  getNextUid,
  shouldCrossfade,
  shouldPreload,
} from './preload'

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

/** Running coordinator. */
export interface Coordinator {
  controls: PlaybackControls
  /** Begins reacting to the store; returns the stop function. */
  start(): () => void
}

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError'

/** Creates a coordinator; nothing runs until `start()`. */
export const createCoordinator = (deps: CoordinatorDeps): Coordinator => {
  const { registry, getSurface, logPlay } = deps
  const store = deps.store ?? playerStore
  const send = deps.send ?? dispatch
  const now = deps.now ?? Date.now

  let engine: MediaEngine | undefined
  let stopEngine = () => {}
  let abort: AbortController | undefined
  let activeUid: string | undefined
  let activeNonce = -1
  let preloadedUid: string | undefined
  let errorStreak = 0
  let isSettling = false
  let hasStarted = false
  let crossfadeUid: string | undefined
  let incoming: Incoming | undefined
  const crossfader = createCrossfader({
    registry,
    getSurface,
    getVolume: () => effectiveVolume(),
  })

  const patch = (change: Partial<PlaybackState>) =>
    store.setState((state) => ({ playback: { ...state.playback, ...change } }))
  const setStatus = (status: PlaybackStatus) => {
    if (store.getState().playback.status !== status) patch({ status })
  }
  const effectiveVolume = () => {
    const { prefs } = store.getState()
    return prefs.isMuted ? 0 : prefs.volume
  }
  const syncPosition = () => {
    if (!engine) return
    const { position, duration } = engine.getSnapshot()
    patch({
      positionAt: { position, wallClock: now() },
      durationSeconds: duration > 0 ? duration : undefined,
    })
  }
  const markStarted = (item: MediaItem) => {
    if (hasStarted) return
    hasStarted = true
    logPlay?.(item)
  }

  const fail = () => {
    errorStreak += 1
    setStatus('error')
    const { queue } = store.getState()
    if (errorStreak >= Math.max(queue.playOrder.length, 1)) return
    send({ type: 'next', reason: 'user' })
  }

  const handleEnded = (item: MediaItem) => {
    syncPosition()
    if (!item.transition.autoAdvance) return setStatus('ended')
    const before = store.getState().queue
    send({ type: 'next', reason: 'ended' })
    const after = store.getState().queue
    if (
      getCurrentUid(after) === getCurrentUid(before) &&
      after.restartNonce === before.restartNonce
    )
      setStatus('ended')
  }

  const maybePreload = (item: MediaItem) => {
    if (!engine) return
    const { queue } = store.getState()
    const nextUid = getNextUid(queue)
    const upcoming = nextUid === undefined ? undefined : queue.items[nextUid]
    if (!upcoming || nextUid === preloadedUid) return
    const { position, duration } = engine.getSnapshot()
    const seconds = getCrossfadeSeconds(
      store.getState().prefs.crossfadeSeconds,
      item,
      upcoming
    )
    if (!shouldPreload(position, duration, seconds)) return
    preloadedUid = nextUid
    registry
      .get(upcoming.kind)
      .then((target) => target.preload?.(upcoming))
      .catch(() => {})
  }

  const maybeCrossfade = (item: MediaItem) => {
    if (!engine || crossfader.isBusy || !abort) return
    const { queue, prefs, playback } = store.getState()
    const nextUid = getNextUid(queue)
    const upcoming = nextUid === undefined ? undefined : queue.items[nextUid]
    if (!upcoming || nextUid === crossfadeUid || playback.status !== 'playing')
      return
    const seconds = getCrossfadeSeconds(prefs.crossfadeSeconds, item, upcoming)
    const { position, duration } = engine.getSnapshot()
    if (!shouldCrossfade(position, duration, seconds)) return
    crossfadeUid = nextUid
    const mine = abort
    void crossfader
      .begin(upcoming, engine, seconds, mine.signal)
      .then((started) => {
        if (!started) return
        if (abort !== mine || activeUid !== item.uid)
          return started.engine.destroy()
        incoming = started
        send({ type: 'next', reason: 'ended' })
        if (incoming) {
          incoming = undefined
          started.engine.destroy()
        }
      })
  }

  const onEvent = (event: EngineEvent, item: MediaItem) => {
    if (event.type === 'timeupdate') {
      errorStreak = 0
      syncPosition()
      maybePreload(item)
      maybeCrossfade(item)
    } else if (event.type === 'infochange' && engine)
      patch({ details: pickDetails(engine.getSnapshot()) })
    else if (event.type === 'ended') handleEnded(item)
    else if (event.type === 'error' && event.fatal) fail()
    else if (event.type === 'statuschange' && !isSettling && engine) {
      const { status } = engine.getSnapshot()
      if (status === 'playing' || status === 'paused') {
        setStatus(status)
        if (status === 'playing') markStarted(item)
      }
    }
  }

  const activate = async (uid: string, isRestart: boolean) => {
    const state = store.getState()
    const item = state.queue.items[uid]
    if (!item) return
    abort?.abort()
    const mine = new AbortController()
    abort = mine
    activeUid = uid
    activeNonce = state.queue.restartNonce
    preloadedUid = undefined
    crossfadeUid = undefined
    hasStarted = false
    isSettling = true
    patch({ details: undefined })
    const startAt = isRestart ? 0 : getPositionAt(state.playback, now())
    try {
      const target = await registry.get(item.kind)
      if (mine.signal.aborted) return
      stopEngine()
      if (engine && engine !== target) engine.pause()
      engine = target
      const surface = getSurface()
      if (surface) target.attach(surface)
      target.setVolume(effectiveVolume())
      if (state.playback.rate !== 1) target.setRate(state.playback.rate)
      await target.load(item, { startAt, signal: mine.signal })
      if (mine.signal.aborted) return
      stopEngine = target.subscribe((event) => onEvent(event, item))
      syncPosition()
      isSettling = false
      if (store.getState().playback.status === 'paused') return
      await target.play().then(
        () => {
          setStatus('playing')
          markStarted(item)
        },
        () => setStatus('paused')
      )
    } catch (error) {
      if (mine.signal.aborted || isAbort(error)) return
      isSettling = false
      fail()
    } finally {
      if (abort === mine) isSettling = false
    }
  }

  /** Takes over the engine the crossfade already started. */
  const adopt = (taken: Incoming, uid: string) => {
    const item = store.getState().queue.items[uid]
    const outgoing = engine
    abort?.abort()
    abort = undefined
    stopEngine()
    activeUid = uid
    activeNonce = store.getState().queue.restartNonce
    preloadedUid = undefined
    hasStarted = false
    patch({ details: undefined })
    if (outgoing)
      crossfader.retire(outgoing, store.getState().prefs.crossfadeSeconds)
    registry.adopt(taken.engine.kind, taken.engine)
    engine = taken.engine
    stopEngine = engine.subscribe((event) => onEvent(event, item))
    syncPosition()
    setStatus('playing')
    markStarted(item)
  }

  const applyStatus = (status: PlaybackStatus) => {
    if (!engine || isSettling) return
    const engineStatus = engine.getSnapshot().status
    if (status === 'playing' && engineStatus !== 'playing')
      engine.play().catch(() => setStatus('paused'))
    else if (status === 'paused' && engineStatus === 'playing') {
      engine.pause()
      syncPosition()
    }
  }

  const onState = (state: PlayerState, previous?: PlayerState) => {
    const uid = getCurrentUid(state.queue)
    if (uid === undefined) {
      if (activeUid !== undefined) {
        abort?.abort()
        engine?.pause()
        activeUid = undefined
      }
    } else if (uid !== activeUid) {
      const taken = incoming?.uid === uid ? incoming : undefined
      incoming = undefined
      if (taken) adopt(taken, uid)
      else void activate(uid, false)
    } else if (state.queue.restartNonce !== activeNonce)
      void activate(uid, true)
    if (!previous) return
    if (state.playback.status !== previous.playback.status)
      applyStatus(state.playback.status)
    const { prefs } = state
    if (
      prefs.volume !== previous.prefs.volume ||
      prefs.isMuted !== previous.prefs.isMuted
    )
      engine?.setVolume(effectiveVolume())
  }

  const controls: PlaybackControls = {
    play: () => setStatus('playing'),
    pause: () => setStatus('paused'),
    toggle() {
      const { status } = store.getState().playback
      if (status === 'idle' || status === 'error') return
      if (status === 'ended') controls.seek(0)
      setStatus(
        status === 'paused' || status === 'ended' ? 'playing' : 'paused'
      )
    },
    seek(seconds) {
      engine?.seek(seconds)
      patch({ positionAt: { position: seconds, wallClock: now() } })
    },
    setVolume(volume) {
      store.setState((state) => ({ prefs: { ...state.prefs, volume } }))
    },
    setRate(rate) {
      engine?.setRate(rate)
      patch({ rate })
    },
    setCaptions: (languageCode) => engine?.setCaptions?.(languageCode),
  }

  return {
    controls,
    start() {
      const unsubscribe = store.subscribe(onState)
      onState(store.getState())
      return () => {
        unsubscribe()
        abort?.abort()
        stopEngine()
        crossfader.dispose()
        void registry.destroyAll()
        engine = undefined
        activeUid = undefined
      }
    },
  }
}

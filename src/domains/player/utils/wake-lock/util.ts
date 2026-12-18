/**
 * Keeps the screen awake while someone reads.
 *
 * @module domains/player/utils/wake-lock/util
 * @remarks
 * The browser drops the lock whenever the tab is hidden, so it is asked for
 * again when the tab comes back. Where there is no Screen Wake Lock the screen
 * sleeps as usual.
 */

interface SentinelLike {
  release(): Promise<void>
}

interface WakeLockEnv {
  request?: (type: 'screen') => Promise<SentinelLike>
  doc: Pick<
    Document,
    'visibilityState' | 'addEventListener' | 'removeEventListener'
  >
}

const defaultEnv = (): WakeLockEnv => ({
  request: (
    navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<SentinelLike> }
    }
  ).wakeLock?.request.bind(navigator.wakeLock),
  doc: document,
})

export const createWakeLock = (env: WakeLockEnv = defaultEnv()) => {
  let sentinel: SentinelLike | undefined
  let isWanted = false
  const acquire = () => {
    if (!isWanted || sentinel || env.doc.visibilityState !== 'visible') return
    env
      .request?.('screen')
      .then((next) => {
        if (isWanted) sentinel = next
        else void next.release()
      })
      .catch(() => undefined)
  }
  const onVisible = () => {
    // The browser released it when the tab hid.
    if (env.doc.visibilityState === 'hidden') sentinel = undefined
    else acquire()
  }
  return {
    hold() {
      if (isWanted) return
      isWanted = true
      env.doc.addEventListener('visibilitychange', onVisible)
      acquire()
    },
    release() {
      if (!isWanted) return
      isWanted = false
      env.doc.removeEventListener('visibilitychange', onVisible)
      const held = sentinel
      sentinel = undefined
      void held?.release().catch(() => undefined)
    },
  }
}

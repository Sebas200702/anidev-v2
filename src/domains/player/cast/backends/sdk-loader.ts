/**
 * Lazy loader of the Google Cast Web Sender SDK.
 *
 * @module domains/player/cast/backends/sdk-loader
 * @remarks
 * Nothing is requested until `load()` is called, which only happens when the
 * user presses the cast button. The script comes from `gstatic.com`, already
 * allowed by the CSP `script-src`.
 */
import { CAST_SDK_TIMEOUT_MS, CAST_SDK_URL } from '@player/cast/constants'
import type { CastGlobals } from './sdk-types'

/** Browser pieces the loader needs, replaced in tests. */
export interface SdkLoaderEnv {
  window: Record<string, unknown>
  appendScript(src: string, onError: () => void): void
}

/** Environment bound to the real document. */
const createBrowserSdkEnv = (): SdkLoaderEnv => ({
  window: window as unknown as Record<string, unknown>,
  appendScript(src, onError) {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onerror = onError
    document.head.append(script)
  },
})

/**
 * Creates a loader that injects the SDK once and caches the result.
 *
 * @param env - Browser pieces (defaults to the real ones)
 * @param timeoutMs - How long to wait for the SDK to report ready
 */
export const createSdkLoader = (
  givenEnv?: SdkLoaderEnv,
  timeoutMs = CAST_SDK_TIMEOUT_MS
): (() => Promise<CastGlobals>) => {
  let pending: Promise<CastGlobals> | undefined
  return () => {
    pending ??= new Promise<CastGlobals>((resolve, reject) => {
      const env = givenEnv ?? createBrowserSdkEnv()
      const fail = () => {
        pending = undefined
        reject(new Error('Cast SDK unavailable'))
      }
      const timer = setTimeout(fail, timeoutMs)
      env.window.__onGCastApiAvailable = (isAvailable: boolean) => {
        clearTimeout(timer)
        if (!isAvailable) return fail()
        resolve({
          cast: env.window.cast as CastGlobals['cast'],
          chrome: env.window.chrome as CastGlobals['chrome'],
        })
      }
      env.appendScript(CAST_SDK_URL, () => {
        clearTimeout(timer)
        fail()
      })
    })
    return pending
  }
}

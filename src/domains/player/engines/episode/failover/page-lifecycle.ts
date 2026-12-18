/**
 * Tab visibility and page lifecycle, as the startup stall watch sees them.
 *
 * @module domains/player/engines/episode/failover/page-lifecycle
 * @remarks
 * A hidden tab (another app in front on a phone) makes the browser defer
 * media loading, so a source that cannot load there is not a failed source.
 * Restoring a frozen or bfcache page has the same effect on a load that was
 * in flight.
 */

/** The document and window members the lifecycle reads. */
export interface PageLifecycleEnv {
  doc: Pick<
    Document,
    'visibilityState' | 'addEventListener' | 'removeEventListener'
  >
  win: Pick<Window, 'addEventListener' | 'removeEventListener'>
}

/** What brought the page back. */
export type PageReturn = 'visible' | 'pageshow' | 'resume'

/** Handlers of {@link watchPageLifecycle}. */
export interface PageLifecycleHandlers {
  /** The tab went to the background or was frozen. */
  onHidden: () => void
  /** The tab is usable again; `reason` says how. */
  onReturn: (reason: PageReturn) => void
}

/** The real document and window, `undefined` outside the browser. */
export const browserLifecycleEnv = (): PageLifecycleEnv | undefined =>
  typeof document === 'undefined' || typeof window === 'undefined'
    ? undefined
    : { doc: document, win: window }

/** `true` while the tab is in the background. */
export const isPageHidden = (env: PageLifecycleEnv | undefined): boolean =>
  env?.doc.visibilityState === 'hidden'

/**
 * Reports the tab going away and coming back: `visibilitychange`, `freeze`,
 * `pagehide`, `pageshow` with `persisted` (bfcache) and `resume`.
 *
 * @returns Stops listening
 */
export const watchPageLifecycle = (
  env: PageLifecycleEnv | undefined,
  { onHidden, onReturn }: PageLifecycleHandlers
): (() => void) => {
  if (!env) return () => undefined
  const { doc, win } = env
  const onVisibility = () => {
    if (doc.visibilityState === 'hidden') onHidden()
    else onReturn('visible')
  }
  const onPageShow = (event: Event) => {
    if ((event as PageTransitionEvent).persisted) onReturn('pageshow')
  }
  const onResume = () => onReturn('resume')
  doc.addEventListener('visibilitychange', onVisibility)
  doc.addEventListener('freeze', onHidden)
  doc.addEventListener('resume', onResume)
  win.addEventListener('pageshow', onPageShow)
  win.addEventListener('pagehide', onHidden)
  return () => {
    doc.removeEventListener('visibilitychange', onVisibility)
    doc.removeEventListener('freeze', onHidden)
    doc.removeEventListener('resume', onResume)
    win.removeEventListener('pageshow', onPageShow)
    win.removeEventListener('pagehide', onHidden)
  }
}

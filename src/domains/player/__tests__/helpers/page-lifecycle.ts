/**
 * Fake page lifecycle (document + window) for the visibility-aware stall tests.
 *
 * @module domains/player/__tests__/helpers/page-lifecycle
 */
import type { PageLifecycleEnv } from '@player/engines/episode/failover'

/** Scriptable tab: tests hide, show, freeze and restore it. */
export const createFakePage = (initial: 'visible' | 'hidden' = 'visible') => {
  const doc = new EventTarget() as EventTarget & {
    visibilityState: 'visible' | 'hidden'
  }
  doc.visibilityState = initial
  const win = new EventTarget()
  const env = { doc, win } as unknown as PageLifecycleEnv
  return {
    env,
    hide() {
      doc.visibilityState = 'hidden'
      doc.dispatchEvent(new Event('visibilitychange'))
    },
    show() {
      doc.visibilityState = 'visible'
      doc.dispatchEvent(new Event('visibilitychange'))
    },
    /** The page is leaving (navigation, bfcache). */
    pagehide() {
      win.dispatchEvent(new Event('pagehide'))
    },
    /** bfcache restore. */
    restore(persisted = true) {
      const event = new Event('pageshow') as Event & { persisted: boolean }
      event.persisted = persisted
      win.dispatchEvent(event)
    },
    resume() {
      doc.dispatchEvent(new Event('resume'))
    },
  }
}

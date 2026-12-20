/**
 * A mode chosen while the track is still loading.
 *
 * @module domains/player/engines/audio/load-handover
 * @remarks
 * The change loads the other element in parallel and the load ends with
 * whichever one the viewer chose: the stale element's wait is cut as soon as
 * the choice is made, and its source is dropped when the other one took over.
 */
import type { LoadWait } from './fallback'
import { waitForLoad } from './fallback'
import { unloadElement } from './helpers'
import { waitUntilReady } from './ready'

/** HAVE_FUTURE_DATA: the element can already play. */
const CAN_PLAY = 3

/** Creates the handover of one engine. */
export const createLoadHandover = () => {
  let current: AbortController | undefined
  let change: Promise<boolean> | undefined

  /** Waits out the change(s) made during the load; ends on a playable element. */
  const settle = async (wait: LoadWait, signal: AbortSignal) => {
    while (change) {
      const running = change
      change = undefined
      await running
    }
    const { element, elements } = wait
    if (elements.getActive() !== element) return unloadElement(element)
    if (element.readyState < CAN_PLAY) await waitUntilReady(element, signal)
  }

  return {
    /** Waits for the load; a change made meanwhile takes it over. */
    async wait(wait: LoadWait): Promise<void> {
      const control = new AbortController()
      current = control
      change = undefined
      try {
        await waitForLoad({
          ...wait,
          signal: AbortSignal.any([wait.signal, control.signal]),
        })
      } catch (error) {
        if (!change || wait.signal.aborted) throw error
        await settle(wait, wait.signal)
      }
    },
    /** Records the change that took over the load of the element. */
    take(result: Promise<boolean>) {
      change = result
      current?.abort()
    },
  }
}

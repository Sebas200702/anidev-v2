/**
 * `false` during server rendering and hydration, `true` afterwards.
 *
 * @module domains/player/components/MediaShell/use-has-mounted
 * @remarks
 * The store restores the saved queue from `localStorage` on the client only,
 * so anything derived from it must wait until hydration finished to keep the
 * server markup and the first client render identical.
 */
import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** Whether the component is past hydration. */
export const useHasMounted = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

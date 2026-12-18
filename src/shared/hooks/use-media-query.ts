/**
 * Live match state of a CSS media query.
 *
 * @module shared/hooks/use-media-query
 */
import { useSyncExternalStore } from 'react'

/**
 * @param query - Media query, e.g. `(pointer: coarse)`
 * @returns Whether it matches now; `false` on the server and first paint
 */
export const useMediaQuery = (query: string): boolean =>
  useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false
  )

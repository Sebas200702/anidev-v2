/**
 * Below 768px the settings open as a bottom sheet.
 *
 * @module domains/player/components/SettingsAside/use-is-phone
 */
import { useSyncExternalStore } from 'react'

const QUERY = '(max-width: 767px)'

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export const useIsPhone = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  )

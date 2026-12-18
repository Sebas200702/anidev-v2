/**
 * Below 768px the settings open as a bottom sheet.
 *
 * @module domains/player/components/SettingsAside/use-is-phone
 */
import { useMediaQuery } from '@hooks/use-media-query'

export const useIsPhone = (): boolean => useMediaQuery('(max-width: 767px)')

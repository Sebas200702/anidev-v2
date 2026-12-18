/**
 * Whether the primary pointer is a finger (phones and tablets).
 *
 * @module domains/player/components/TouchControls/use-is-touch
 */
import { useMediaQuery } from '@hooks/use-media-query'

export const useIsTouch = (): boolean => useMediaQuery('(pointer: coarse)')

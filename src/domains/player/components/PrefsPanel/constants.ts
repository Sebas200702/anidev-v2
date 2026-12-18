/**
 * Copy of the preferences panel.
 *
 * @module domains/player/components/PrefsPanel/constants
 */
import type { MiniPlace, ResumePref, SkipSegmentsPref } from '@player/types'
import type { PageAnimation } from '@player/utils/manga-animation'
import type { ReaderBackground } from '@player/utils/manga-visual'
import type { FitMode } from '@player/utils/manga-zoom'

export const RESUME_LABEL: Record<ResumePref, string> = {
  auto: 'Continue where I left off',
  start: 'Always start over',
  ask: 'Ask',
}

export const SKIP_LABEL: Record<SkipSegmentsPref, string> = {
  never: 'Never',
  button: 'Button',
  auto: 'Auto',
}

export const PLACE_LABEL: Record<MiniPlace, string> = {
  'bottom-right': 'Bottom right',
  'bottom-left': 'Bottom left',
  'top-right': 'Top right',
  'top-left': 'Top left',
  free: 'Where I drop it',
}

export const ANIMATION_LABEL: Record<PageAnimation, string> = {
  none: 'None',
  slide: 'Slide',
  fade: 'Crossfade',
  curl: 'Curl',
}

export const FIT_LABEL: Record<FitMode, string> = {
  width: 'Width',
  height: 'Height',
  original: 'Original',
}

export const BACKGROUND_LABEL: Record<ReaderBackground, string> = {
  black: 'Black',
  white: 'White',
  sepia: 'Sepia',
}

export const RESUME_OPTIONS = ['auto', 'start', 'ask'] as const
export const SKIP_OPTIONS = ['never', 'button', 'auto'] as const
export const PLACE_OPTIONS = [
  'bottom-right',
  'bottom-left',
  'top-right',
  'top-left',
  'free',
] as const
export const ANIMATION_OPTIONS = ['none', 'slide', 'fade', 'curl'] as const
export const FIT_OPTIONS = ['width', 'height', 'original'] as const
export const BACKGROUND_OPTIONS = ['black', 'white', 'sepia'] as const

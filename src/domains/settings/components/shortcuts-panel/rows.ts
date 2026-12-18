/**
 * The actions of the shortcuts panel, in the order of the mockup.
 *
 * @module domains/settings/components/shortcuts-panel/rows
 */
import type { IconComponent } from '@components/icon'
import { DEFAULT_KEYS } from '@player/default-extras'
import type { KeyAction } from '@player/types'
import {
  IconBadgeCc,
  IconGauge,
  IconMaximize,
  IconPictureInPicture,
  IconPlayerPlay,
  IconPlayerSkipForward,
  IconPlayerTrackNext,
  IconPlayerTrackPrevFilled,
  IconRewindBackward10,
  IconRewindForward10,
  IconSearch,
  IconVolumeOff,
} from '@tabler/icons-react'

/** Actions with a key to choose; "search" is the quick search of the site. */
export type PanelAction = KeyAction | 'search'

/** Key of each action until the viewer chooses another. */
export const PANEL_DEFAULT_KEYS: Record<PanelAction, string> = {
  ...DEFAULT_KEYS,
  search: '/',
}

export const ROWS: readonly (readonly [PanelAction, string, IconComponent])[] =
  [
    ['toggle', 'Play or pause', IconPlayerPlay],
    ['back', 'Jump back', IconRewindBackward10],
    ['forward', 'Jump forward', IconRewindForward10],
    ['next', 'Next episode', IconPlayerTrackNext],
    ['skip', 'Skip opening or ending', IconPlayerSkipForward],
    ['subtitles', 'Subtitles', IconBadgeCc],
    ['mute', 'Mute', IconVolumeOff],
    ['fullscreen', 'Full screen', IconMaximize],
    ['pip', 'Picture in picture', IconPictureInPicture],
    ['slower', 'Slower', IconPlayerTrackPrevFilled],
    ['faster', 'Faster', IconGauge],
    ['search', 'Search AniDev', IconSearch],
  ]

/**
 * Sections and shortcut rows of the preferences panel.
 *
 * @module domains/player/utils/prefs-sections/constants
 */
import type { KeyAction } from '@player/types'

/** Identifier of a preferences section. */
export type PrefsSectionId =
  | 'playback'
  | 'subtitles'
  | 'image'
  | 'shortcuts'
  | 'reader'

/** Navigation entry of the panel (shell FIG. 14-20). */
export interface PrefsSection {
  id: PrefsSectionId
  label: string
  /** Only meaningful with a physical keyboard (hidden on touch-only). */
  keyboardOnly?: boolean
}

/** The five sections, in navigation order. */
export const PREFS_SECTIONS: readonly PrefsSection[] = [
  { id: 'playback', label: 'Playback' },
  { id: 'subtitles', label: 'Subtitles' },
  { id: 'image', label: 'Image' },
  { id: 'shortcuts', label: 'Shortcuts', keyboardOnly: true },
  { id: 'reader', label: 'Reader' },
]

/** One row of the shortcut list. */
export interface ShortcutRow {
  label: string
  keys: readonly string[]
  /** Actions of the last keys, in order: the viewer may have changed them. */
  actions?: readonly KeyAction[]
}

/** Shortcuts of the episode player, mirroring `engines/episode/shortcuts`. */
export const SHORTCUT_GROUPS: readonly {
  title: string
  rows: readonly ShortcutRow[]
}[] = [
  {
    title: 'Playback',
    rows: [
      { label: 'Play / pause', keys: ['Space', 'K'], actions: ['toggle'] },
      {
        label: 'Jump back / forward',
        keys: ['J', 'L'],
        actions: ['back', 'forward'],
      },
      { label: 'Rewind / forward 5 s', keys: ['←', '→'] },
      { label: 'Volume', keys: ['↑', '↓'] },
      { label: 'Mute', keys: ['M'], actions: ['mute'] },
      {
        label: 'Speed − / +',
        keys: ['<', '>'],
        actions: ['slower', 'faster'],
      },
      { label: 'Jump to %', keys: ['0 – 9'] },
    ],
  },
  {
    title: 'Queue and tracks',
    rows: [
      {
        label: 'Next / previous',
        keys: ['N', 'Shift+N'],
        actions: ['next', 'previous'],
      },
      { label: 'Skip segment', keys: ['S'], actions: ['skip'] },
      { label: 'Subtitles', keys: ['C'], actions: ['subtitles'] },
    ],
  },
  {
    title: 'Window',
    rows: [
      { label: 'Fullscreen', keys: ['F'], actions: ['fullscreen'] },
      { label: 'Picture in picture', keys: ['P'], actions: ['pip'] },
      { label: 'Move mini player', keys: ['Alt+arrows'] },
      { label: 'Reorder in queue', keys: ['Alt+↑↓'] },
    ],
  },
]

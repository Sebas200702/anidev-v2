/**
 * Glyphs of the positions list.
 *
 * @module domains/people/components/position-list/constants
 */
import {
  IconBook2,
  IconBriefcase,
  IconBrush,
  IconMicrophone,
  IconMicrophone2,
  IconMovie,
  IconMusic,
  IconPencil,
  IconUser,
  type TablerIcon,
} from '@tabler/icons-react'

/**
 * Keyword (lowercase, matched as a substring of the position name) to glyph;
 * the first match wins, so specific names come before generic ones.
 */
export const POSITION_ICON_RULES: readonly (readonly [string, TablerIcon])[] = [
  ['song', IconMicrophone2],
  ['voice', IconMicrophone],
  ['director', IconMovie],
  ['producer', IconBriefcase],
  ['script', IconPencil],
  ['writer', IconPencil],
  ['composition', IconPencil],
  ['music', IconMusic],
  ['compos', IconMusic],
  ['sound', IconMusic],
  ['animation', IconBrush],
  ['design', IconBrush],
  ['original', IconBook2],
]

export const DEFAULT_POSITION_ICON: TablerIcon = IconUser

/** Shortest bar (percent of the track) a position always gets. */
export const MIN_POSITION_PERCENT = 4

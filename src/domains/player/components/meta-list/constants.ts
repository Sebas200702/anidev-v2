/**
 * Icons and tones of the player page meta lists.
 *
 * @module domains/player/components/meta-list/constants
 */
import {
  IconBook2,
  IconBuildingSkyscraper,
  IconCalendar,
  IconClock,
  IconDeviceTv,
  IconFolder,
  IconLanguage,
  IconListNumbers,
  IconMicrophone2,
  IconMovie,
  IconMusic,
  IconPlayerPause,
  IconProgress,
  IconStarFilled,
  IconTag,
  IconTrophy,
} from '@tabler/icons-react'
import type { MetaTone } from './types'

/** Every icon a meta entry can use, by key. */
export const META_ICONS = {
  artist: IconMicrophone2,
  book: IconBook2,
  calendar: IconCalendar,
  chapters: IconListNumbers,
  clock: IconClock,
  genres: IconTag,
  language: IconLanguage,
  magazine: IconFolder,
  music: IconMusic,
  paused: IconPlayerPause,
  progress: IconProgress,
  rank: IconTrophy,
  star: IconStarFilled,
  studio: IconBuildingSkyscraper,
  tv: IconDeviceTv,
  video: IconMovie,
} as const

/** Text colour per tone; the icon inherits it except on the default tone. */
export const META_TONE_CLASSES: Record<MetaTone, string> = {
  default: 'text-neutral-200',
  accent: 'text-editorial-ink',
  warning: 'text-warning',
  muted: 'text-neutral-500',
}

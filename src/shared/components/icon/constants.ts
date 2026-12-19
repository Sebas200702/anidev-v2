/**
 * Icons drawn from the page's SVG sprite instead of inline markup.
 *
 * @module shared/components/icon/constants
 * @remarks
 * The ones repeated across cards and song tiles (score stars, store links,
 * play buttons, dossier rows…). Each is defined once per page as a
 * `<symbol>` and every use is a `<use>` reference, which shrinks the HTML
 * and skips a React render per icon. Any other icon still renders inline.
 */
import {
  IconArrowRight,
  IconArrowUpRight,
  IconBrandAmazon,
  IconBrandApple,
  IconBrandSpotify,
  IconBrandYoutube,
  IconCalendar,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconDeviceTv,
  IconDotsVertical,
  IconLanguage,
  IconListDetails,
  IconLock,
  IconLockCheck,
  IconLogin2,
  IconMail,
  IconMicrophone,
  IconMovie,
  IconPlayerPauseFilled,
  IconPlayerPlay,
  IconPlayerPlayFilled,
  IconPlaylistAdd,
  IconStarFilled,
  IconTrophy,
  IconUser,
  IconUserPlus,
} from '@tabler/icons-react'
import type { IconComponent } from './types'

export const SPRITE_ICONS: readonly IconComponent[] = [
  IconArrowRight,
  IconArrowUpRight,
  IconBrandAmazon,
  IconBrandApple,
  IconBrandSpotify,
  IconBrandYoutube,
  IconCalendar,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconDeviceTv,
  IconDotsVertical,
  IconLanguage,
  IconListDetails,
  IconLock,
  IconLockCheck,
  IconLogin2,
  IconMail,
  IconMicrophone,
  IconMovie,
  IconPlayerPauseFilled,
  IconPlayerPlay,
  IconPlayerPlayFilled,
  IconPlaylistAdd,
  IconStarFilled,
  IconTrophy,
  IconUser,
  IconUserPlus,
]

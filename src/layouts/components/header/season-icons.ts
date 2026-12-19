/**
 * Icon of each broadcast season, shown in the header utility strip.
 *
 * @module layouts/components/header/season-icons
 * @remarks
 * Lives apart from `constants.ts` because the client header script imports
 * the constants; keeping the icon components here keeps them out of that
 * bundle.
 */
import {
  IconFlower,
  IconLeaf,
  IconSnowflake,
  IconSun,
} from '@tabler/icons-react'
import type { ANIME_SEASONS } from './constants'

/** Icon component for each season name. */
export const SEASON_ICONS = {
  Winter: IconSnowflake,
  Spring: IconFlower,
  Summer: IconSun,
  Fall: IconLeaf,
} as const satisfies Record<(typeof ANIME_SEASONS)[number], unknown>

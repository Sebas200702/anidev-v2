/**
 * Store providers of a theme (shared by the song rows).
 *
 * @module domains/anime/components/theme-player/constants
 */
import {
  IconBrandAmazon,
  IconBrandApple,
  IconBrandSpotify,
} from '@tabler/icons-react'
import type { TablerIcon } from '@tabler/icons-react'

/** Icon and accessible name per supported store provider. */
export const THEME_STORES: Record<string, { icon: TablerIcon; name: string }> =
  {
    spotify: { icon: IconBrandSpotify, name: 'Spotify' },
    apple: { icon: IconBrandApple, name: 'Apple Music' },
    amazon: { icon: IconBrandAmazon, name: 'Amazon Music' },
  }

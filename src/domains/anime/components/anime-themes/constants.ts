/**
 * Store links shown on each openings & endings row.
 *
 * @module domains/anime/components/anime-themes/constants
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

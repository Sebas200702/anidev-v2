/**
 * Types of the song card parts.
 *
 * @module domains/search/components/song-parts/types
 */
import type { TablerIcon } from '@tabler/icons-react'

/** One store link a song card renders. */
export interface SongStore {
  icon: TablerIcon
  name: string
  url: string
}

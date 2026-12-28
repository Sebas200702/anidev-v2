/**
 * What the queue column shows and can do.
 *
 * @module domains/player/components/QueueColumn/column-types
 */
import type { QueueRowData } from './QueueRow'
import type { SaveAsPlaylist } from './use-save-as-playlist'

/** Everything the column can do to the queue. */
export interface QueueActions {
  onSelect: (uid: string) => void
  onRemove: (uid: string) => void
  onPlayNext: (uid: string) => void
  /** Moves a row to an index among the upcoming rows. */
  onMove: (uid: string, upcomingIndex: number) => void
  onKeyMove: (uid: string, key: 'ArrowUp' | 'ArrowDown') => void
  /** `anchor`: the button the question points at. */
  onClear: (anchor?: HTMLElement) => void
  onClearHistory: (anchor?: HTMLElement) => void
  onShuffle: () => void
  onRepeat: () => void
  onCrossfade: (seconds: number) => void
}

/** Props of {@link QueueColumnView}. */
export interface QueueColumnViewProps {
  current?: QueueRowData
  upcoming: QueueRowData[]
  history: QueueRowData[]
  /** Right side of the heading, for example `9 items · 52 min`. */
  summary: string
  isShuffle: boolean
  repeat: 'off' | 'all' | 'one'
  /** Manga queues: the manga the chapters come from. */
  playingFrom?: string
  /** More items waiting to be queued, for example `Loading more as you watch · 310 more episodes`. */
  moreLabel?: string
  crossfadeSeconds: number
  canCrossfade: boolean
  /** Live-region text announcing a keyboard move. */
  announcement?: string
  actions: QueueActions
  /** "Save as playlist"; absent where the queue cannot be saved. */
  playlist?: SaveAsPlaylist
}

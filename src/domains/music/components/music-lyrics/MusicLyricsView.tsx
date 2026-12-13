/**
 * MusicLyricsView — the lyrics of the song page: tabs, line list and states.
 *
 * @module domains/music/components/music-lyrics/MusicLyricsView
 * @remarks
 * Presentational: it renders what it is given and calls back. Three exclusive
 * tabs (original, romaji, translation); a tab without data is disabled with
 * its reason. A synced song marks the active line and, when the page can seek,
 * turns each line into a button; unsynced lyrics are plain text without times
 * or the follow switch. The empty and error states offer "Buscar de nuevo".
 */
import type { LyricLine } from '@player/utils/lyric-timing'
import type { RefObject } from 'react'
import type { LyricTab, LyricTabOption, TranslationLayer } from './helpers'
import { MusicLyricsEmpty } from './MusicLyricsEmpty'
import { MusicLyricsLines } from './MusicLyricsLines'

export interface MusicLyricsViewProps {
  title: string
  status: 'ready' | 'empty' | 'error' | 'loading'
  lines: LyricLine[]
  isSynced: boolean
  tabs: LyricTabOption[]
  tab: LyricTab
  layers: { id: TranslationLayer; label: string }[]
  layer: TranslationLayer
  activeIndex: number
  isFollowing: boolean
  listRef?: RefObject<HTMLOListElement | null>
  /** Present when a click on a line can seek the player. */
  onSeek?: (line: LyricLine) => void
  onTab: (tab: LyricTab) => void
  onLayer: (layer: TranslationLayer) => void
  onFollow: (isFollowing: boolean) => void
  onRetry: () => void
}

const TAB_CLASS =
  'font-label min-h-9 cursor-pointer px-3 text-[11px] font-bold tracking-[0.16em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-focus aria-pressed:bg-editorial-accent aria-pressed:text-neutral-50 text-on-surface-muted hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40'

export function MusicLyricsView(props: MusicLyricsViewProps) {
  const { status, tabs, tab, layers, layer, isSynced } = props
  if (status !== 'ready')
    return (
      <MusicLyricsEmpty
        title={props.title}
        status={status}
        onRetry={props.onRetry}
      />
    )
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="group"
          aria-label="Idioma de la letra"
          className="border-border-strong rounded-editorial flex overflow-hidden border-2"
        >
          {tabs.map(({ id, label, isDisabled, reason }) => (
            <button
              key={id}
              type="button"
              disabled={isDisabled}
              title={reason}
              aria-pressed={tab === id}
              onClick={() => props.onTab(id)}
              className={TAB_CLASS}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'translation' && layers.length > 1 && (
          <select
            aria-label="Idioma de la traducción"
            value={layer}
            onChange={(event) =>
              props.onLayer(event.target.value as TranslationLayer)
            }
            className="border-border-strong bg-surface text-on-surface rounded-editorial h-9 border-2 px-2 text-xs"
          >
            {layers.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        )}
        {isSynced && props.onSeek && (
          <label className="text-on-surface-muted ml-auto flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={props.isFollowing}
              onChange={(event) => props.onFollow(event.target.checked)}
              className="accent-editorial-accent size-4"
            />
            Seguir la letra mientras suena
          </label>
        )}
      </div>
      {!isSynced && (
        <p className="text-on-surface-muted text-sm">
          Esta letra no se mueve con la canción.
        </p>
      )}
      <MusicLyricsLines
        lines={props.lines}
        isSynced={isSynced}
        tab={tab}
        layer={layer}
        activeIndex={props.activeIndex}
        listRef={props.listRef}
        onSeek={props.onSeek}
      />
    </div>
  )
}

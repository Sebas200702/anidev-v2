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
import { formatClock } from '@player/utils/format-time'
import type { RefObject } from 'react'
import type { LyricTab, LyricTabOption, TranslationLayer } from './helpers'
import { getLineText } from './helpers'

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

function Empty({
  title,
  status,
  onRetry,
}: Pick<MusicLyricsViewProps, 'title' | 'status' | 'onRetry'>) {
  const isError = status === 'error'
  return (
    <div className="border-border-strong rounded-editorial flex flex-col items-start gap-2 border-2 border-dashed p-6">
      <h3 className="font-heading text-on-surface text-base font-bold">
        {isError ? 'No pudimos cargar la letra' : 'Aún no hay letra'}
      </h3>
      <p className="text-on-surface-muted text-sm">
        {isError
          ? 'Inténtalo de nuevo en un momento.'
          : `Todavía no tenemos la letra de «${title}».`}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={status === 'loading'}
        className="button-secondary mt-1 h-9 px-3 text-[11px]"
      >
        {status === 'loading' ? 'Buscando…' : 'Buscar de nuevo'}
      </button>
    </div>
  )
}

export function MusicLyricsView(props: MusicLyricsViewProps) {
  const { status, lines, isSynced, tabs, tab, layers, layer, activeIndex } =
    props
  if (status !== 'ready') return <Empty {...props} />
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
      <ol
        ref={props.listRef}
        data-music-lyric-lines
        className="border-border bg-surface-raised/40 rounded-editorial flex max-h-96 flex-col overflow-y-auto border p-2"
      >
        {lines.map((line, index) => {
          const isActive = isSynced && index === activeIndex
          const text = getLineText(line, tab, layer)
          const time =
            isSynced && line.timeMs !== undefined
              ? formatClock(line.timeMs / 1000)
              : undefined
          const body = (
            <>
              {time && (
                <time className="font-label text-on-surface-subtle w-12 shrink-0 text-xs tabular-nums">
                  {time}
                </time>
              )}
              <span>{text}</span>
            </>
          )
          const rowClass = `flex w-full items-baseline gap-3 rounded-sm px-3 py-1.5 text-left text-[15px] ${
            isActive
              ? 'bg-brand-950 text-on-surface font-bold'
              : 'text-on-surface-muted'
          }`
          return (
            <li
              key={`${line.timeMs ?? 'p'}-${index}`}
              aria-current={isActive ? 'true' : undefined}
              data-active={isActive ? 'true' : undefined}
            >
              {props.onSeek && time ? (
                <button
                  type="button"
                  onClick={() => props.onSeek?.(line)}
                  className={`${rowClass} hover:text-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-focus`}
                >
                  {body}
                </button>
              ) : (
                <div className={rowClass}>{body}</div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

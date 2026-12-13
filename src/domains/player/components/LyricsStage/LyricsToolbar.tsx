/**
 * LyricsToolbar — language toggles and timing offset over the lyrics.
 *
 * @module domains/player/components/LyricsStage/LyricsToolbar
 * @remarks
 * Original, Romaji, Spanish, English and any other language the track has
 * toggle independently; layers without data are disabled with the reason. The offset chip nudges by 0.1 s and resets on click of its
 * value; unsynced lyrics have no offset.
 */
import { OFFSET_STEP_MS } from '@player/services/lyrics'
import type {
  LayerOption,
  LyricLayer,
  SyncQuality,
} from '@player/utils/lyric-timing'
import { IconClock, IconMinus, IconPlus } from '@tabler/icons-react'
import type { LyricsStyle } from '@player/services/lyrics'
import { LyricsStyleMenu } from './LyricsStyleMenu'
import { LyricsSyncControls } from './LyricsSyncControls'
import { LyricsSyncModeToggle } from './LyricsSyncModeToggle'

/** Props of {@link LyricsToolbar}. */
export interface LyricsToolbarProps {
  layers: LyricLayer[]
  options: LayerOption[]
  offsetMs: number
  isSynced: boolean
  /** Alignment state shown as a status chip; omitted = no chip. */
  syncState?: 'synced' | 'plain'
  /** A machine translation is on screen. */
  hasMachineTranslation?: boolean
  /** Full-song lyrics over a shorter cut: chip plus the fit toggle. */
  syncQuality?: SyncQuality
  isFitted?: boolean
  onToggleFit?: () => void
  /** Word-sync preference; omitted hides the control. */
  sync?: 'auto' | 'line'
  onSyncChange?: (sync: 'auto' | 'line') => void
  /** Lyric style controls; omitted hides the button. */
  lyricsStyle?: LyricsStyle
  previewText?: string
  onStyleChange?: (change: Partial<LyricsStyle>) => void
  onStyleReset?: () => void
  onToggleLayer: (layer: LyricLayer) => void
  onNudge: (deltaMs: number) => void
  onResetOffset: () => void
  /** `header`: karaoke header slot, no outer padding. */
  variant?: 'docked' | 'header'
}

const BUTTON =
  "font-label focus-visible:outline-focus rounded-editorial border-border-strong relative h-8 cursor-pointer border px-3 text-[11px] tracking-[0.14em] text-neutral-300 uppercase hover:border-neutral-50 focus-visible:outline-2 aria-pressed:border-editorial-accent aria-pressed:bg-editorial-accent/15 aria-pressed:text-editorial-ink aria-pressed:after:absolute aria-pressed:after:inset-x-2 aria-pressed:after:bottom-0.5 aria-pressed:after:h-0.5 aria-pressed:after:bg-editorial-accent aria-pressed:after:content-[''] disabled:cursor-not-allowed disabled:opacity-40"

const CHIP =
  'font-label rounded-editorial inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold tracking-[0.2em] uppercase'

const CHIPS = {
  synced: ['border border-success text-success', 'Synced'],
  plain: ['border border-warning text-warning', 'Not synced'],
} as const

/** Toggle group plus offset chip. */
export function LyricsToolbar(props: LyricsToolbarProps) {
  const seconds = (props.offsetMs / 1000).toFixed(1)
  return (
    <div
      className={
        props.variant === 'header'
          ? 'flex flex-wrap items-center justify-end gap-2'
          : 'flex flex-wrap items-center gap-2 px-4 pt-3'
      }
    >
      <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
        <legend className="sr-only">Lyrics languages</legend>
        {props.options.map((option) => (
          <button
            key={option.layer}
            type="button"
            aria-pressed={
              option.isEnabled && props.layers.includes(option.layer)
            }
            aria-busy={option.isLoading || undefined}
            disabled={!option.isEnabled}
            title={option.hint}
            onClick={() => props.onToggleLayer(option.layer)}
            className={BUTTON}
          >
            {option.label}
          </button>
        ))}
      </fieldset>
      {props.hasMachineTranslation ? (
        <span
          className={`${CHIP} border border-neutral-500 text-neutral-300`}
          title="Translated automatically by a machine translation service; wording and meaning can be wrong."
        >
          Machine translation · may be inaccurate
        </span>
      ) : null}
      {props.sync && props.onSyncChange ? (
        <LyricsSyncModeToggle sync={props.sync} onChange={props.onSyncChange} />
      ) : null}
      {props.lyricsStyle && props.onStyleChange && props.onStyleReset ? (
        <LyricsStyleMenu
          style={props.lyricsStyle}
          previewText={props.previewText}
          onChange={props.onStyleChange}
          onReset={props.onStyleReset}
          hasBackground={props.variant === 'header'}
        />
      ) : null}
      <LyricsSyncControls
        quality={props.syncQuality}
        isFitted={props.isFitted ?? false}
        onToggleFit={props.onToggleFit}
      />
      {props.syncState ? (
        <span className={`${CHIP} ${CHIPS[props.syncState][0]}`}>
          {CHIPS[props.syncState][1]}
        </span>
      ) : null}
      {props.isSynced ? (
        <fieldset className="font-label border-border-strong rounded-editorial m-0 ml-auto flex min-w-0 items-center gap-1 border p-0 pl-2.5 text-[11px] tracking-[0.14em] text-neutral-300 uppercase">
          <legend className="sr-only">Lyrics offset</legend>
          <button
            type="button"
            aria-label="Delay lyrics by 0.1 seconds"
            onClick={() => props.onNudge(-OFFSET_STEP_MS)}
            className={`${BUTTON} grid size-8 place-items-center border-0 px-0`}
          >
            <IconMinus aria-hidden="true" className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset offset"
            onClick={props.onResetOffset}
            className="focus-visible:outline-focus min-w-20 cursor-pointer text-center uppercase focus-visible:outline-2"
          >
            <IconClock
              aria-hidden="true"
              className="mr-1.5 inline size-3.5 align-text-bottom"
              strokeWidth={1.75}
            />
            Offset <b className="text-neutral-50">{seconds} s</b>
          </button>
          <button
            type="button"
            aria-label="Advance lyrics by 0.1 seconds"
            onClick={() => props.onNudge(OFFSET_STEP_MS)}
            className={`${BUTTON} grid size-8 place-items-center border-0 px-0`}
          >
            <IconPlus aria-hidden="true" className="size-3.5" />
          </button>
        </fieldset>
      ) : null}
    </div>
  )
}

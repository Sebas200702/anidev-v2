/**
 * LyricsSyncControls — drift warning and "fit to this version" toggle.
 *
 * @module domains/player/components/LyricsStage/LyricsSyncControls
 * @remarks
 * Lyric times come from the full song while the playing audio can be a
 * shorter TV-size cut. The chip says so; the optional fit scales the times
 * linearly, which is only an approximation, so it is off by default.
 */
import type { SyncQuality } from '@player/utils/lyric-timing'

/** Props of {@link LyricsSyncControls}. */
export interface LyricsSyncControlsProps {
  quality?: SyncQuality
  isFitted: boolean
  onToggleFit?: () => void
}

const CHIP =
  'font-label rounded-editorial inline-flex items-center border border-warning px-1.5 py-0.5 text-[10px] font-bold tracking-[0.2em] text-warning uppercase'

const EXPLAIN =
  'These lyrics are timed for the full song but this version is shorter, so the highlight can drift after a skipped section. Use the offset, or fit the timing to this version.'

/** Chip and fit toggle; nothing unless the lyrics outrun the audio. */
export function LyricsSyncControls(props: Readonly<LyricsSyncControlsProps>) {
  if (props.quality !== 'partial') return null
  return (
    <>
      <span className={CHIP} title={EXPLAIN}>
        {props.isFitted
          ? 'Fitted to this version'
          : 'Full-song lyrics · timing may drift'}
      </span>
      {props.onToggleFit ? (
        <button
          type="button"
          aria-pressed={props.isFitted}
          title="Scales the timing linearly to this version's length (approximate)"
          onClick={props.onToggleFit}
          className="font-label focus-visible:outline-focus rounded-editorial border-border-strong h-8 cursor-pointer border px-3 text-[11px] tracking-[0.14em] text-neutral-300 uppercase hover:border-neutral-50 focus-visible:outline-2 aria-pressed:border-editorial-accent aria-pressed:bg-editorial-accent/15 aria-pressed:text-editorial-ink"
        >
          Fit to this version
        </button>
      ) : null}
    </>
  )
}

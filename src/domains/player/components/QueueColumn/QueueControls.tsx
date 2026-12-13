/**
 * QueueControls — shuffle, repeat and crossfade of the queue, presentational.
 *
 * @module domains/player/components/QueueColumn/QueueControls
 */
import {
  IconArrowsShuffle,
  IconRepeat,
  IconRepeatOff,
  IconRepeatOnce,
} from '@tabler/icons-react'
import { MAX_CROSSFADE_SECONDS } from '@player/constants'
import type { RepeatMode } from '@player/types'

/** Props of {@link QueueControls}. */
export interface QueueControlsProps {
  isShuffle: boolean
  repeat: RepeatMode
  crossfadeSeconds: number
  /** Hidden when the queue holds no music. */
  canCrossfade: boolean
  onShuffle: () => void
  onRepeat: () => void
  onCrossfade: (seconds: number) => void
}

const BUTTON =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-300 transition-colors hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:text-brand-300'

const RANGE =
  'focus-visible:outline-focus h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-none bg-[linear-gradient(to_right,var(--color-brand-700)_var(--fill),var(--color-neutral-700)_var(--fill))] focus-visible:outline-2 focus-visible:outline-offset-4 [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-neutral-50 [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-neutral-50'

const REPEAT_LABEL: Record<RepeatMode, string> = {
  off: 'Repeat: off',
  all: 'Repeat: whole queue',
  one: 'Repeat: this item',
}

const REPEAT_ICON = {
  off: IconRepeatOff,
  all: IconRepeat,
  one: IconRepeatOnce,
}

/** Mode buttons and the crossfade slider. */
export function QueueControls(props: Readonly<QueueControlsProps>) {
  const RepeatIcon = REPEAT_ICON[props.repeat]
  const { crossfadeSeconds } = props
  return (
    <div data-queue-controls className="flex items-center gap-1.5 py-1.5">
      <button
        type="button"
        aria-label="Shuffle"
        aria-pressed={props.isShuffle}
        className={BUTTON}
        onClick={props.onShuffle}
      >
        <IconArrowsShuffle aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label={REPEAT_LABEL[props.repeat]}
        aria-pressed={props.repeat !== 'off'}
        className={BUTTON}
        onClick={props.onRepeat}
      >
        <RepeatIcon aria-hidden="true" className="size-5" />
      </button>
      {props.canCrossfade ? (
        <label className="ml-1 flex min-w-0 flex-1 items-center gap-2">
          <span className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
            Crossfade
          </span>
          <input
            type="range"
            min={0}
            max={MAX_CROSSFADE_SECONDS}
            step={1}
            value={crossfadeSeconds}
            aria-valuetext={
              crossfadeSeconds === 0 ? 'No crossfade' : `${crossfadeSeconds} s`
            }
            onChange={(event) => props.onCrossfade(Number(event.target.value))}
            style={
              {
                '--fill': `${(crossfadeSeconds / MAX_CROSSFADE_SECONDS) * 100}%`,
              } as never
            }
            className={RANGE}
          />
          <span className="font-label w-9 text-right text-[11px] text-neutral-400 tabular-nums">
            {crossfadeSeconds === 0 ? 'Off' : `${crossfadeSeconds} s`}
          </span>
        </label>
      ) : null}
    </div>
  )
}

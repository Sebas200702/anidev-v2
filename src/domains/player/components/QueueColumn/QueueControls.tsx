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

const REPEAT_LABEL: Record<RepeatMode, string> = {
  off: 'Repetir: desactivado',
  all: 'Repetir: toda la cola',
  one: 'Repetir: este ítem',
}

const REPEAT_ICON = {
  off: IconRepeatOff,
  all: IconRepeat,
  one: IconRepeatOnce,
}

/** Mode buttons and the crossfade slider. */
export function QueueControls(props: QueueControlsProps) {
  const RepeatIcon = REPEAT_ICON[props.repeat]
  const { crossfadeSeconds } = props
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Orden aleatorio"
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
        <label className="ml-auto flex items-center gap-2">
          <span className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
            Fundido
          </span>
          <input
            type="range"
            min={0}
            max={MAX_CROSSFADE_SECONDS}
            step={1}
            value={crossfadeSeconds}
            aria-valuetext={
              crossfadeSeconds === 0 ? 'Sin fundido' : `${crossfadeSeconds} s`
            }
            onChange={(event) => props.onCrossfade(Number(event.target.value))}
            className="focus-visible:outline-focus accent-brand-400 h-1 w-20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
          />
          <span className="font-label w-9 text-right text-[11px] text-neutral-300 tabular-nums">
            {crossfadeSeconds === 0 ? 'Off' : `${crossfadeSeconds} s`}
          </span>
        </label>
      ) : null}
    </div>
  )
}

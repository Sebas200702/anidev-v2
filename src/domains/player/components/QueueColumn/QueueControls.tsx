/**
 * Queue controls — shuffle and repeat buttons, and the crossfade slider.
 *
 * @module domains/player/components/QueueColumn/QueueControls
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconArrowsShuffle,
  IconPlaylistAdd,
  IconRepeat,
  IconRepeatOff,
  IconRepeatOnce,
} from '@tabler/icons-react'
import { MAX_CROSSFADE_SECONDS } from '@player/constants'
import type { RepeatMode } from '@player/types'
import type { SaveAsPlaylist } from './use-save-as-playlist'

/** Props of {@link QueueModes} and {@link QueueCrossfade}. */
export interface QueueControlsProps {
  isShuffle: boolean
  repeat: RepeatMode
  crossfadeSeconds: number
  onShuffle: () => void
  onRepeat: () => void
  onCrossfade: (seconds: number) => void
}

const BUTTON =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-300 transition-colors hover:bg-veil/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:text-brand-300'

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

/** Shuffle and repeat, for the heading line. */
export function QueueModes(
  props: Readonly<
    Pick<QueueControlsProps, 'isShuffle' | 'repeat' | 'onShuffle' | 'onRepeat'>
  >
) {
  const RepeatIcon = REPEAT_ICON[props.repeat]
  return (
    <div data-queue-controls className="flex shrink-0 items-center">
      <button
        type="button"
        aria-label={clientText('Shuffle')}
        aria-pressed={props.isShuffle}
        className={BUTTON}
        onClick={props.onShuffle}
      >
        <IconArrowsShuffle aria-hidden="true" className="size-[18px]" />
      </button>
      <button
        type="button"
        aria-label={clientText(REPEAT_LABEL[props.repeat])}
        aria-pressed={props.repeat !== 'off'}
        className={BUTTON}
        onClick={props.onRepeat}
      >
        <RepeatIcon aria-hidden="true" className="size-[18px]" />
      </button>
    </div>
  )
}

/** Crossfade slider; only queues with music show it. */
export function QueueCrossfade({
  crossfadeSeconds,
  onCrossfade,
}: Readonly<Pick<QueueControlsProps, 'crossfadeSeconds' | 'onCrossfade'>>) {
  return (
    <label className="flex shrink-0 items-center gap-2.5">
      <span className="font-label text-10 tracking-[0.12em] text-neutral-400 uppercase">
        {clientText('Crossfade')}
      </span>
      <input
        type="range"
        min={0}
        max={MAX_CROSSFADE_SECONDS}
        step={1}
        value={crossfadeSeconds}
        aria-valuetext={
          crossfadeSeconds === 0
            ? clientText('No crossfade')
            : `${crossfadeSeconds} s`
        }
        onChange={(event) => onCrossfade(Number(event.target.value))}
        style={
          {
            '--fill': `${(crossfadeSeconds / MAX_CROSSFADE_SECONDS) * 100}%`,
          } as never
        }
        className={RANGE}
      />
      <span className="font-label text-11 w-9 text-right text-neutral-400 tabular-nums">
        {crossfadeSeconds === 0 ? clientText('Off') : `${crossfadeSeconds} s`}
      </span>
    </label>
  )
}

/** "Save as playlist": the queue's songs become a playlist of the account. */
export function SaveButton({
  playlist,
}: Readonly<{ playlist: SaveAsPlaylist }>) {
  const isBusy = playlist.status === 'saving'
  return (
    <button
      type="button"
      aria-label={clientText('Save as playlist')}
      title={clientText('Save as playlist')}
      disabled={isBusy}
      aria-busy={isBusy}
      className={`${BUTTON} disabled:cursor-wait disabled:opacity-60`}
      onClick={playlist.onSave}
    >
      <IconPlaylistAdd aria-hidden="true" className="size-[18px]" />
    </button>
  )
}

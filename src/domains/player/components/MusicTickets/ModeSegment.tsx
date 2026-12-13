/**
 * ModeSegment — the AUDIO | VIDEO segmented ticket.
 *
 * @module domains/player/components/MusicTickets/ModeSegment
 */
import { IconHeadphones, IconMovie } from '@tabler/icons-react'

/** Props of {@link ModeSegment}. */
export interface ModeSegmentProps {
  mode: 'audio' | 'video'
  isDisabled: boolean
  hasVideo: boolean
  onMode: (mode: 'audio' | 'video') => void
}

const BASE =
  'font-label focus-visible:outline-focus inline-flex h-full cursor-pointer items-center gap-2 px-3 text-[11px] tracking-[0.16em] uppercase transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40'
const ON = 'bg-neutral-50 text-surface'
const OFF = 'text-neutral-300 hover:text-neutral-50'

/** Two-button segment; the current mode reads solid. */
export function ModeSegment({
  mode,
  isDisabled,
  hasVideo,
  onMode,
}: ModeSegmentProps) {
  return (
    <fieldset className="rounded-editorial m-0 inline-flex h-9 min-w-0 overflow-hidden border-2 border-neutral-500 p-0">
      <legend className="sr-only">Modo</legend>
      <button
        type="button"
        aria-label="Audio"
        aria-pressed={mode === 'audio'}
        disabled={isDisabled}
        onClick={() => onMode('audio')}
        className={`${BASE} ${mode === 'audio' ? ON : OFF}`}
      >
        <IconHeadphones
          aria-hidden="true"
          className="size-4"
          strokeWidth={1.75}
        />
        <span className="@max-xs:hidden">Audio</span>
      </button>
      <button
        type="button"
        aria-label="Video"
        aria-pressed={mode === 'video'}
        disabled={isDisabled || !hasVideo}
        title={hasVideo ? undefined : 'Este tema no tiene video'}
        onClick={() => onMode('video')}
        className={`${BASE} ${mode === 'video' ? ON : OFF}`}
      >
        <IconMovie aria-hidden="true" className="size-4" strokeWidth={1.75} />
        <span className="@max-xs:hidden">Video</span>
      </button>
    </fieldset>
  )
}

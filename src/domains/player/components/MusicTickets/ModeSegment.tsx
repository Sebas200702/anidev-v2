/**
 * ModeSegment — the AUDIO | VIDEO segmented ticket.
 *
 * @module domains/player/components/MusicTickets/ModeSegment
 */
import { IconHeadphones, IconMovie } from '@tabler/icons-react'

/** Props of {@link ModeSegment}. */
export interface ModeSegmentProps {
  mode: 'audio' | 'video'
  /** Mode being loaded; it reads as picked, busy, until it is ready. */
  pendingMode?: 'audio' | 'video'
  isDisabled: boolean
  hasVideo: boolean
  onMode: (mode: 'audio' | 'video') => void
  /** `media` is the underline style used over the picture (15.6). */
  variant?: 'ticket' | 'media'
}

const BASE =
  'font-label focus-visible:outline-focus inline-flex h-full cursor-pointer items-center gap-2 px-3 text-[11px] tracking-[0.16em] uppercase transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40'
const ON = 'bg-neutral-50 text-surface'
const OFF = 'text-neutral-300 hover:text-neutral-50'
const MEDIA_ON =
  "relative bg-white/6 text-editorial-ink after:absolute after:inset-x-2 after:bottom-0.5 after:h-[3px] after:bg-editorial-accent after:content-['']"
const MEDIA_OFF = 'text-neutral-400 hover:text-neutral-50'
const MEDIA_DIVIDER = 'not-first:border-l not-first:border-border-strong'

/** Two-button segment; the current mode reads solid. */
export function ModeSegment({
  mode: currentMode,
  pendingMode,
  isDisabled,
  hasVideo,
  onMode,
  variant = 'ticket',
}: Readonly<ModeSegmentProps>) {
  const mode = pendingMode ?? currentMode
  const isMedia = variant === 'media'
  const [on, off] = isMedia
    ? [`${MEDIA_ON} ${MEDIA_DIVIDER}`, `${MEDIA_OFF} ${MEDIA_DIVIDER}`]
    : [ON, OFF]
  return (
    <fieldset
      className={`rounded-editorial m-0 inline-flex h-9 min-w-0 overflow-hidden p-0 ${isMedia ? 'border border-border-strong' : 'border-2 border-neutral-500'}`}
    >
      <legend className="sr-only">Mode</legend>
      <button
        type="button"
        aria-label="Audio"
        aria-pressed={mode === 'audio'}
        aria-busy={pendingMode === 'audio'}
        disabled={isDisabled}
        onClick={() => onMode('audio')}
        className={`${BASE} ${mode === 'audio' ? on : off}`}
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
        aria-busy={pendingMode === 'video'}
        disabled={isDisabled || !hasVideo}
        title={hasVideo ? undefined : 'No video for this song'}
        onClick={() => onMode('video')}
        className={`${BASE} ${mode === 'video' ? on : off}`}
      >
        <IconMovie aria-hidden="true" className="size-4" strokeWidth={1.75} />
        <span className="@max-xs:hidden">Video</span>
      </button>
    </fieldset>
  )
}

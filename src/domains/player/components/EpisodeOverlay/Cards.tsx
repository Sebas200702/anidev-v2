/**
 * Compact card over the video: next episode (see ResumeCard for resume).
 *
 * @module domains/player/components/EpisodeOverlay/Cards
 * @remarks
 * 300px wide, `surface/92` fill, 2px `neutral-700` border; the countdown is a
 * thin accent line (top of the resume card, bottom of the next thumbnail). Copy is plain product language.
 * With auto-play next off the next card only suggests: no countdown.
 */
import { Picture } from '@components/picture/Picture'
import {
  CardShell,
  COMPACT_TICKET,
  GHOST_TICKET,
  LIGHT_TICKET,
} from './Tickets'

/** Props of {@link NextEpisodeCard}. */
export interface NextEpisodeCardProps {
  /** Missing when what follows is not an episode. */
  number?: number
  title: string
  imageUrl?: string
  seconds: number
  remaining: number
  /** Auto-play next is on: the countdown runs and the episode follows. */
  isAuto?: boolean
  /** After many episodes in a row: asks if the viewer is still there. */
  isAsking?: boolean
  onPlay: () => void
  onCancel: () => void
}

/** «SIGUIENTE · EP. 2», with a «REPRODUCIR YA · 8 S» ticket. */
export function NextEpisodeCard({
  number,
  title,
  imageUrl,
  seconds,
  remaining,
  isAuto = true,
  isAsking = false,
  onPlay,
  onCancel,
}: Readonly<NextEpisodeCardProps>) {
  let playLabel = 'Play next'
  if (isAsking) playLabel = 'Keep watching'
  else if (isAuto) playLabel = `Play now · ${seconds} s`
  return (
    <CardShell>
      <div className="flex items-center gap-2.5">
        <div className="bg-surface-raised relative aspect-video w-24 shrink-0 overflow-hidden rounded-editorial">
          {imageUrl ? (
            <Picture imageUrl={imageUrl} alt="" imageStyles="size-full" />
          ) : null}
          {isAuto ? (
            <i
              aria-hidden="true"
              style={{ width: `${Math.max(remaining, 0) * 100}%` }}
              className="bg-brand-300 absolute bottom-0 left-0 block h-0.75"
            />
          ) : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-label text-editorial-ink text-10 tracking-[0.16em] whitespace-nowrap uppercase">
            {isAsking ? 'Still there?' : 'Next'}
            {number !== undefined && ` · Ep. ${number}`}
          </span>
          <span className="truncate text-13 font-bold text-neutral-50">
            {title}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`${LIGHT_TICKET} ${COMPACT_TICKET} flex-1 justify-center`}
          onClick={onPlay}
        >
          {playLabel}
        </button>
        <button
          type="button"
          className={`${GHOST_TICKET} ${COMPACT_TICKET}`}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </CardShell>
  )
}

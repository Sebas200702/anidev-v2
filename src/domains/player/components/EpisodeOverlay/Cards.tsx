/**
 * Compact card over the video: next episode (see ResumeCard for resume).
 *
 * @module domains/player/components/EpisodeOverlay/Cards
 * @remarks
 * Artwork, two lines and the tickets on a solid ground (`CardBody`); the
 * countdown is a thin line at the foot of the card. Copy is plain product
 * language.
 * With auto-play next off the next card only suggests: no countdown.
 */
import { clientText } from '@shared/i18n/translate/client'
import { CARD_GROUND, CardBody } from './CardBody'
import { COMPACT_TICKET, GHOST_TICKET, LIGHT_TICKET } from './Tickets'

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
  let playLabel = clientText('Play next')
  if (isAsking) playLabel = clientText('Keep watching')
  else if (isAuto)
    playLabel = clientText('Play now · {seconds} s', { seconds: seconds ?? 0 })
  const kicker = isAsking ? clientText('Still there?') : clientText('Next')
  return (
    <div className={CARD_GROUND}>
      <CardBody
        imageUrl={imageUrl}
        meta={
          number === undefined
            ? kicker
            : `${kicker} · ${clientText('Ep. {number}', { number })}`
        }
        title={title}
        remaining={isAuto ? remaining : undefined}
      >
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
          {clientText('Cancel')}
        </button>
      </CardBody>
    </div>
  )
}

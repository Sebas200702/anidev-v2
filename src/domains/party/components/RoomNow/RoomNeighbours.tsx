/**
 * RoomNeighbours — previous and next of the queue; pressing one picks it.
 *
 * @module domains/party/components/RoomNow/RoomNeighbours
 */
import { Picture } from '@components/picture/Picture'
import { act } from '@party/session'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import type { Neighbour } from './neighbours'
import { clientText } from '@shared/i18n/translate/client'

const BOX =
  'border-border-strong rounded-editorial flex min-h-16 min-w-0 items-center gap-2 border p-2 text-left'

interface CardProps {
  side: 'previous' | 'next'
  card?: Neighbour
}

function Card({ side, card }: Readonly<CardProps>) {
  const isNext = side === 'next'
  const Chevron = isNext ? IconChevronRight : IconChevronLeft
  const chevron = <Chevron aria-hidden="true" className="size-4 flex-none" />
  if (!card)
    return (
      <span className={`${BOX} opacity-45`}>
        {isNext ? null : chevron}
        <span className="text-13 flex-1 font-semibold">
          {isNext
            ? clientText('Nothing up next')
            : clientText('Nothing played before')}
        </span>
        {isNext ? chevron : null}
      </span>
    )
  return (
    <button
      type="button"
      aria-label={clientText(
        isNext ? 'Next in queue: {title}' : 'Previous in queue: {title}',
        { title: card.title }
      )}
      onClick={() =>
        void act('pick', { type: 'setCurrent', payload: { uid: card.uid } })
      }
      className={`${BOX} hover:border-on-surface focus-visible:outline-focus cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2`}
    >
      {isNext ? null : chevron}
      {card.imageUrl ? (
        <span className="rounded-editorial h-8 w-14 flex-none overflow-hidden">
          <Picture
            imageUrl={card.imageUrl}
            alt=""
            imageStyles="size-full object-cover"
          />
        </span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-label text-on-surface-muted text-11 tracking-[0.14em] uppercase">
          {card.label}
        </span>
        <span className="font-heading text-13 line-clamp-2 leading-snug font-bold">
          {card.title}
        </span>
      </span>
      {isNext ? chevron : null}
    </button>
  )
}

export function RoomNeighbours({
  previous,
  next,
}: Readonly<{ previous?: Neighbour; next?: Neighbour }>) {
  return (
    <nav
      aria-label={clientText('Neighbour items')}
      className="grid max-w-180 gap-2.5 sm:grid-cols-2"
    >
      <Card side="previous" card={previous} />
      <Card side="next" card={next} />
    </nav>
  )
}

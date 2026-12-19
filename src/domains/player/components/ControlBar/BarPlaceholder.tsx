/**
 * BarPlaceholder — the docked bar painted on the server, before hydration.
 *
 * @module domains/player/components/ControlBar/BarPlaceholder
 * @remarks Rendered by `player-dock.astro` without a client directive, so
 * the bar's row and meta line show with the first paint instead of after the
 * shell hydrates. It is the same `ControlBar` with the item's title and
 * length and the kind's icons, inert. The live bar portals into the same
 * slot after it; the placeholder hides itself once it is no longer the
 * slot's only child.
 */
import type { MediaItem } from '@player/types'
import { buildHeadline } from '@player/utils/episode-bar'
import { formatClock } from '@player/utils/format-time'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import {
  IconBrandYoutube,
  IconCast,
  IconListDetails,
  IconMicrophone2,
  IconPictureInPicture,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconVolume,
  type Icon,
} from '@tabler/icons-react'
import { ControlBar } from './ControlBar'
import { HeroButton } from './HeroButton'

const noop = () => undefined

function Glyph({
  icon: GlyphIcon,
  phone = true,
  desktop = true,
}: Readonly<{ icon: Icon; phone?: boolean; desktop?: boolean }>) {
  return (
    <span
      className={`${QUIET_CLASS} ${phone ? '' : 'max-sm:hidden'} ${desktop ? '' : 'lg:hidden'}`}
    >
      <GlyphIcon aria-hidden="true" className="size-5" strokeWidth={1.75} />
    </span>
  )
}

const metaItem = (item: MediaItem): string => {
  if (item.kind === 'episode')
    return buildHeadline(item.payload.number, item.title, item.subtitle)
  if (item.kind === 'music' && item.subtitle)
    return `${item.subtitle} — ${item.title}`
  return [item.title, item.subtitle].filter(Boolean).join(' — ')
}

const transport = (item: MediaItem) =>
  item.kind === 'trailer' ? (
    <Glyph icon={IconVolume} phone={false} />
  ) : (
    <>
      <Glyph icon={IconPlayerSkipBackFilled} />
      <Glyph icon={IconPlayerSkipForwardFilled} />
      <Glyph icon={IconVolume} phone={false} />
    </>
  )

const afterGear = (item: MediaItem) => {
  if (item.kind === 'trailer') return <Glyph icon={IconBrandYoutube} />
  if (item.kind === 'episode')
    return (
      <>
        <Glyph icon={IconCast} phone={false} />
        <Glyph icon={IconPictureInPicture} phone={false} />
      </>
    )
  return <Glyph icon={IconCast} phone={false} />
}

export function BarPlaceholder({ item }: Readonly<{ item: MediaItem }>) {
  return (
    <div
      aria-hidden="true"
      inert
      data-bar-placeholder
      className="[&:not(:only-child)]:hidden"
    >
      <ControlBar
        hero={<HeroButton status="paused" onToggle={noop} />}
        position="00:00"
        duration={formatClock(item.durationSeconds ?? 0)}
        timeline={<div className="h-1 w-full rounded-full bg-neutral-700" />}
        transport={transport(item)}
        beforeGear={
          item.kind === 'music' ? (
            <>
              <Glyph icon={IconMicrophone2} />
              <Glyph icon={IconListDetails} desktop={false} />
            </>
          ) : undefined
        }
        afterGear={afterGear(item)}
        meta={{ item: metaItem(item) }}
        onSettings={noop}
        onFullscreen={noop}
      />
    </div>
  )
}

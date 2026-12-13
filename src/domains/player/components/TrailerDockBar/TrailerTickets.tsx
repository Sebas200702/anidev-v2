/**
 * TrailerTickets — the ticket row of the trailer bar, presentational.
 *
 * @module domains/player/components/TrailerDockBar/TrailerTickets
 * @remarks
 * Subs (T3), speed (T2), the quality chip (T4, information only: YouTube
 * decides it) and "Open on YouTube" (T5, the way out for PiP and cast).
 */
import {
  IconBadgeCc,
  IconBrandYoutube,
  IconExternalLink,
  IconGauge,
} from '@tabler/icons-react'
import type { CaptionsState } from '@player/types'
import { getCaptionsLabel, getQualityLabel, getSpeedLabel } from './helpers'
import { TICKET_CLASS } from '@player/components/TicketMenu'
import { TICKET_ICON_CLASS } from './constants'
import { TrailerMenu } from './TrailerMenu'

/** Props of {@link TrailerTickets}. */
export interface TrailerTicketsProps {
  rate: number
  /** Speeds YouTube offers for this video. */
  rates: readonly number[]
  captions?: CaptionsState
  qualityHeight?: number
  youtubeUrl: string
  onSetRate: (rate: number) => void
  onSetCaptions: (languageCode: string | null) => void
}

const ICON = TICKET_ICON_CLASS
const OFF = 'off'

/** Subs, speed, quality and external link. */
export function TrailerTickets(props: TrailerTicketsProps) {
  const { captions } = props
  const hasTracks = (captions?.tracks.length ?? 0) > 0
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <TrailerMenu
        title="YouTube subtitles"
        widthClass="w-65"
        footnote="YouTube controls the subtitle style."
        disabledReason={hasTracks ? undefined : 'This video has no subtitles'}
        items={[
          { id: OFF, label: 'Off', isChecked: !captions?.active },
          ...(captions?.tracks ?? []).map((track) => ({
            id: track.languageCode,
            label: track.label,
            hint: track.isAuto ? 'Auto' : undefined,
            isChecked: captions?.active === track.languageCode,
          })),
        ]}
        onSelect={(id) => props.onSetCaptions(id === OFF ? null : id)}
      >
        <IconBadgeCc aria-hidden="true" className={ICON} strokeWidth={1.75} />
        {getCaptionsLabel(captions)}
      </TrailerMenu>
      <TrailerMenu
        title="Speed"
        footnote="Only the ones YouTube offers for this video."
        items={props.rates.map((rate) => ({
          id: String(rate),
          label: rate === 1 ? '1× · Normal' : getSpeedLabel(rate),
          isChecked: rate === props.rate,
        }))}
        onSelect={(id) => props.onSetRate(Number(id))}
      >
        <IconGauge aria-hidden="true" className={ICON} strokeWidth={1.75} />
        <span className="text-neutral-400 group-aria-expanded:text-editorial-ink @max-xs:hidden">
          Speed
        </span>
        {getSpeedLabel(props.rate)}
      </TrailerMenu>
      <span
        title="Quality is informational: YouTube decides"
        className="font-label inline-flex h-9 items-center gap-2 rounded-editorial border-2 border-dashed border-neutral-500 px-3 text-[11px] tracking-[0.16em] text-neutral-300 uppercase"
      >
        <IconBrandYoutube
          aria-hidden="true"
          className={ICON}
          strokeWidth={1.75}
        />
        {getQualityLabel(props.qualityHeight)}
      </span>
      <a
        href={props.youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`${TICKET_CLASS} group`}
      >
        <IconExternalLink
          aria-hidden="true"
          className={ICON}
          strokeWidth={1.75}
        />
        Open on YouTube
      </a>
    </div>
  )
}

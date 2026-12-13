/**
 * TrailerTickets — the ticket row of the trailer bar, presentational.
 *
 * @module domains/player/components/TrailerDockBar/TrailerTickets
 * @remarks
 * Subs (T3), speed (T2), the quality chip (T4, information only: YouTube
 * decides it) and "Abrir en YouTube" (T5, the way out for PiP and cast).
 */
import {
  IconBadgeCc,
  IconBrandYoutube,
  IconExternalLink,
  IconGauge,
} from '@tabler/icons-react'
import type { CaptionsState } from '@player/types'
import { getCaptionsLabel, getQualityLabel, getSpeedLabel } from './helpers'
import { TICKET, TrailerMenu } from './TrailerMenu'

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

const ICON = 'size-4 text-neutral-300'
const OFF = 'off'

/** Subs, speed, quality and external link. */
export function TrailerTickets(props: TrailerTicketsProps) {
  const { captions } = props
  const hasTracks = (captions?.tracks.length ?? 0) > 0
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <TrailerMenu
        title="Subtítulos de YouTube"
        footnote="YouTube controla el estilo de los subtítulos."
        disabledReason={
          hasTracks ? undefined : 'Este vídeo no ofrece subtítulos'
        }
        items={[
          { id: OFF, label: 'Desactivados', isChecked: !captions?.active },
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
        title="Velocidad"
        footnote="Solo las que YouTube ofrece para este vídeo."
        items={props.rates.map((rate) => ({
          id: String(rate),
          label: getSpeedLabel(rate),
          isChecked: rate === props.rate,
        }))}
        onSelect={(id) => props.onSetRate(Number(id))}
      >
        <IconGauge aria-hidden="true" className={ICON} strokeWidth={1.75} />
        <span className="text-neutral-400 @max-xs:hidden">Vel</span>
        {getSpeedLabel(props.rate)}
      </TrailerMenu>
      <span
        title="Calidad informativa: la decide YouTube"
        className="font-label inline-flex h-9 items-center gap-2 rounded-editorial border-2 border-dashed border-neutral-600 px-3 text-[11px] tracking-[0.16em] text-neutral-300 uppercase"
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
        className={TICKET}
      >
        <IconExternalLink
          aria-hidden="true"
          className={ICON}
          strokeWidth={1.75}
        />
        Abrir en YouTube
      </a>
    </div>
  )
}

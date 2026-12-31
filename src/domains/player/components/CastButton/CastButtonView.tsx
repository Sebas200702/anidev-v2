/**
 * CastButtonView — the quiet "Cast" icon, presentational.
 *
 * @module domains/player/components/CastButton/CastButtonView
 * @remarks
 * Lives in the quiet icon group of the episode and music-video bars
 * (shared-patterns 15.6). Hidden while no target is available; pressed
 * (brand ink) while a TV plays the media.
 */
import { clientText } from '@shared/i18n/translate/client'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import type { CastPhase } from '@player/cast/types'
import { IconCast } from '@tabler/icons-react'

/** Props of {@link CastButtonView}. */
export interface CastButtonViewProps {
  phase: CastPhase
  /** Name of the TV, when the browser reports one. */
  device?: string
  onPress: () => void
}

const labelOf = ({ phase, device }: CastButtonViewProps) => {
  if (phase === 'connected')
    return clientText('Casting to {device}', {
      device: device ?? clientText('your TV'),
    })
  return phase === 'connecting'
    ? clientText('Connecting to your TV')
    : clientText('Cast')
}

/** Cast icon button; renders nothing when no device can be reached. */
export function CastButtonView(props: Readonly<CastButtonViewProps>) {
  if (props.phase === 'unavailable') return null
  const label = labelOf(props)
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={props.phase === 'connected'}
      aria-busy={props.phase === 'connecting'}
      className={`${QUIET_CLASS} aria-busy:animate-pulse`}
      onClick={props.onPress}
      data-cast-button
    >
      <IconCast aria-hidden="true" className="size-5" strokeWidth={1.75} />
    </button>
  )
}

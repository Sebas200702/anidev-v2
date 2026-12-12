/**
 * MusicTickets — the music-only tickets of the docked audio bar.
 *
 * @module domains/player/components/MusicTickets/MusicTickets
 * @remarks
 * AUDIO | VIDEO segmented ticket, LETRA, VERSIÓN, CALIDAD, FUNDIDO and
 * NORMALIZAR (shared-patterns 15.6). Presentational: the container passes the
 * session and the callbacks. VERSIÓN and CALIDAD only exist when the track
 * offers more than one choice; CALIDAD only in video mode, and a track with
 * no video file disables VIDEO with the reason.
 */
import {
  IconArrowsCross,
  IconBadgeHd,
  IconMicrophone2,
  IconVersions,
  IconWaveSine,
} from '@tabler/icons-react'
import { MenuItem, TicketMenu } from '@player/components/TicketMenu'
import { CROSSFADE_CHOICES } from '@player/constants'
import { ModeSegment } from './ModeSegment'
import { ToggleTicket } from './ToggleTicket'

/** Props of {@link MusicTickets}. */
export interface MusicTicketsProps {
  mode: 'audio' | 'video'
  isSwitching: boolean
  /** `false` when the sources show the track has no video. */
  hasVideo: boolean
  versions: number[]
  version?: number
  resolutions: string[]
  resolution?: string
  crossfadeSeconds: number
  isLyricsVisible: boolean
  isNormalized: boolean
  onMode: (mode: 'audio' | 'video') => void
  onVersion: (version: number) => void
  onResolution: (resolution: string) => void
  onCrossfade: (seconds: number) => void
  onToggleLyrics: () => void
  onToggleNormalize: () => void
}

const ICON = { 'aria-hidden': true, className: 'size-4', strokeWidth: 1.75 }

/** Row of music tickets. */
export function MusicTickets(props: MusicTicketsProps) {
  const { mode, version, resolution } = props
  const isVideo = mode === 'video'
  return (
    <>
      <ModeSegment
        mode={mode}
        isDisabled={props.isSwitching}
        hasVideo={props.hasVideo}
        onMode={props.onMode}
      />
      {props.versions.length > 1 ? (
        <TicketMenu
          icon={<IconVersions {...ICON} />}
          label="Versión"
          value={version === undefined ? '—' : `v${version}`}
          menuLabel="Versión del tema"
        >
          {props.versions.map((entry) => (
            <MenuItem
              key={entry}
              isChecked={entry === version}
              onSelect={() => props.onVersion(entry)}
            >
              {`v${entry}`}
            </MenuItem>
          ))}
        </TicketMenu>
      ) : null}
      {isVideo && props.resolutions.length > 1 ? (
        <TicketMenu
          icon={<IconBadgeHd {...ICON} />}
          label="Calidad"
          value={resolution ?? props.resolutions[0]}
          menuLabel="Calidad del video"
        >
          {props.resolutions.map((entry) => (
            <MenuItem
              key={entry}
              isChecked={entry === (resolution ?? props.resolutions[0])}
              onSelect={() => props.onResolution(entry)}
            >
              {entry}
            </MenuItem>
          ))}
        </TicketMenu>
      ) : null}
      {isVideo ? null : (
        <ToggleTicket
          icon={<IconMicrophone2 {...ICON} />}
          label="Letra"
          isOn={props.isLyricsVisible}
          onToggle={props.onToggleLyrics}
        />
      )}
      <TicketMenu
        icon={<IconArrowsCross {...ICON} />}
        label="Fundido"
        value={
          props.crossfadeSeconds > 0 ? `${props.crossfadeSeconds} s` : 'No'
        }
        menuLabel="Fundido entre temas"
      >
        {CROSSFADE_CHOICES.map((seconds) => (
          <MenuItem
            key={seconds}
            isChecked={seconds === props.crossfadeSeconds}
            onSelect={() => props.onCrossfade(seconds)}
          >
            {seconds > 0 ? `${seconds} s` : 'Sin fundido'}
          </MenuItem>
        ))}
      </TicketMenu>
      <ToggleTicket
        icon={<IconWaveSine {...ICON} />}
        label="Normalizar"
        isOn={props.isNormalized}
        onToggle={props.onToggleNormalize}
      />
    </>
  )
}

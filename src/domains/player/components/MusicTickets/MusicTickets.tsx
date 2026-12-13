/**
 * MusicTickets — the music-only tickets of the docked audio bar.
 *
 * @module domains/player/components/MusicTickets/MusicTickets
 * @remarks
 * AUDIO | VIDEO segmented ticket, LYRICS, VERSION, QUALITY, QUEUE, CROSSFADE and
 * NORMALIZAR (music.html FIG. 01 order) (shared-patterns 15.6). Presentational: the container passes the
 * session and the callbacks. VERSION and QUALITY only exist when the track
 * offers more than one choice; QUALITY only in video mode, and a track with
 * no video file disables VIDEO with the reason.
 */
import {
  IconBadgeHd,
  IconMicrophone2,
  IconPlaylist,
  IconTransitionRight,
  IconVersions,
  IconVolume,
} from '@tabler/icons-react'
import {
  MenuItem,
  TICKET_CLASS,
  TicketMenu,
} from '@player/components/TicketMenu'
import { CROSSFADE_CHOICES } from '@player/constants'
import { ModeSegment } from './ModeSegment'
import { ToggleTicket } from './ToggleTicket'

/** Props of {@link MusicTickets}. */
export interface MusicTicketsProps {
  mode: 'audio' | 'video'
  isSwitching: boolean
  /** Mode being loaded, shown as picked while it loads. */
  pendingMode?: 'audio' | 'video'
  /** `false` when the sources show the track has no video. */
  hasVideo: boolean
  versions: number[]
  version?: number
  resolutions: string[]
  resolution?: string
  crossfadeSeconds: number
  isLyricsVisible: boolean
  isNormalized: boolean
  /** Items in the queue; with `onQueue` it adds the QUEUE ticket. */
  queueCount?: number
  onQueue?: () => void
  onMode: (mode: 'audio' | 'video') => void
  onVersion: (version: number) => void
  onResolution: (resolution: string) => void
  onCrossfade: (seconds: number) => void
  onToggleLyrics: () => void
  onToggleNormalize: () => void
}

const ICON = { 'aria-hidden': true, className: 'size-4', strokeWidth: 1.75 }

/** Row of music tickets. */
export function MusicTickets(props: Readonly<MusicTicketsProps>) {
  const { mode, version, resolution } = props
  const isVideo = mode === 'video'
  return (
    <>
      <ModeSegment
        mode={mode}
        pendingMode={props.pendingMode}
        isDisabled={false}
        hasVideo={props.hasVideo}
        onMode={props.onMode}
      />
      {isVideo ? null : (
        <ToggleTicket
          icon={<IconMicrophone2 {...ICON} />}
          label="Lyrics"
          isOn={props.isLyricsVisible}
          onToggle={props.onToggleLyrics}
        />
      )}
      {props.versions.length > 1 ? (
        <TicketMenu
          icon={<IconVersions {...ICON} />}
          label="Version"
          value={version === undefined ? '—' : `v${version}`}
          menuLabel="Track version"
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
          label="Quality"
          value={resolution ?? props.resolutions[0]}
          menuLabel="Video quality"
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
      {props.onQueue ? (
        <button
          type="button"
          aria-label="Queue"
          title="Queue"
          className={TICKET_CLASS}
          onClick={props.onQueue}
        >
          <IconPlaylist
            aria-hidden="true"
            className="size-4 text-neutral-300"
            strokeWidth={1.75}
          />
          <b className="font-bold">{props.queueCount}</b>
        </button>
      ) : null}
      <TicketMenu
        icon={<IconTransitionRight {...ICON} />}
        label="Crossfade"
        value={
          props.crossfadeSeconds > 0 ? `${props.crossfadeSeconds} s` : 'Off'
        }
        menuLabel="Crossfade between tracks"
      >
        {CROSSFADE_CHOICES.map((seconds) => (
          <MenuItem
            key={seconds}
            isChecked={seconds === props.crossfadeSeconds}
            onSelect={() => props.onCrossfade(seconds)}
          >
            {seconds > 0 ? `${seconds} s` : 'No crossfade'}
          </MenuItem>
        ))}
      </TicketMenu>
      <ToggleTicket
        icon={<IconVolume {...ICON} />}
        label="Normalize"
        isOn={props.isNormalized}
        onToggle={props.onToggleNormalize}
      />
    </>
  )
}

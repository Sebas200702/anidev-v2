/**
 * DockSongActions — the song buttons before the gear: lyrics, audio/video,
 * queue.
 *
 * @module domains/player/components/AudioDockBar/DockSongActions
 */
import { clientText } from '@shared/i18n/translate/client'
import { MusicModeButton } from '@player/components/music-mode-toggle'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconMicrophone2, IconPlaylist } from '@tabler/icons-react'
import type { AudioDockBarViewProps } from './AudioDockBarView'

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

type Props = Pick<
  AudioDockBarViewProps,
  | 'isLyricsVisible'
  | 'onToggleLyrics'
  | 'onToggleMode'
  | 'onModeIntent'
  | 'isVideo'
  | 'hasVideo'
  | 'isSwitching'
  | 'queueCount'
  | 'onQueue'
>

/** Lyrics, audio/video and queue buttons of the docked bar. */
export function DockSongActions(props: Readonly<Props>) {
  return (
    <>
      {props.onToggleLyrics ? (
        <button
          type="button"
          aria-label={clientText('Lyrics')}
          aria-pressed={props.isLyricsVisible ?? false}
          className={`${QUIET_CLASS} aria-pressed:text-brand-300`}
          onClick={props.onToggleLyrics}
        >
          <IconMicrophone2 {...ICON} />
        </button>
      ) : null}
      {props.onToggleMode ? (
        <MusicModeButton
          isVideo={props.isVideo ?? false}
          hasVideo={props.hasVideo ?? true}
          isSwitching={props.isSwitching ?? false}
          onToggle={props.onToggleMode}
          onIntent={props.onModeIntent}
        />
      ) : null}
      <button
        type="button"
        aria-label={clientText('Queue, {count}', { count: props.queueCount })}
        className={`${QUIET_CLASS} lg:hidden`}
        onClick={props.onQueue}
      >
        <IconPlaylist {...ICON} />
      </button>
    </>
  )
}

/**
 * What covers the player while a song changes between video and audio.
 *
 * @module domains/player/components/MusicVideoSurface/MusicSwitchScreen
 */
import { clientText } from '@shared/i18n/translate/client'
import { LoadingSpinner } from '@player/components/MediaShell/LoadingSpinner'
import { useMusicSession } from '@player/engines/audio/session'
import { useCurrentItem } from '@player/stores/use-player-store'
import { createPortal } from 'react-dom'

/** Nothing unless a mode is loading; it never takes clicks. */
export function MusicSwitchScreen({
  target,
}: Readonly<{ target: HTMLElement }>) {
  const to = useMusicSession((state) => state.pendingMode)
  const item = useCurrentItem()
  if (!to) return null
  return createPortal(
    <div
      data-music-switch
      role="status"
      className="bg-surface pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 p-4 text-center"
    >
      <LoadingSpinner />
      <p className="kicker">
        {to === 'audio'
          ? clientText('Switching to audio')
          : clientText('Switching to video')}
      </p>
      <p className="font-heading max-w-full truncate text-sm font-bold text-neutral-50 uppercase">
        {item?.title}
      </p>
    </div>,
    target
  )
}

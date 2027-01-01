/**
 * Binds the remote to the TV song page.
 *
 * @module domains/tv/components/TvMusic/use-music-remote
 * @remarks
 * The rules of the video player with its controls always up: there is no
 * picture to uncover, so Back leaves at once.
 */
import { playbackControls } from '@player/services/coordinator'
import type { useScrub } from '@tv/components/TvPlayer/use-scrub'
import { readTvKey } from '@tv/focus'
import { resolvePlayerKey } from '@tv/player/key-action'
import { leavePlayer } from '@tv/player/navigate'
import { useEffect, useRef } from 'react'

export interface MusicRemoteInput {
  scrub: ReturnType<typeof useScrub>
  onNext: () => void
  /** Only while the queue is open: Back closes it. */
  onCloseQueue?: () => void
}

export const useMusicRemote = (input: MusicRemoteInput): void => {
  const latest = useRef(input)
  latest.current = input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = readTvKey(event)
      if (!key) return
      const { scrub, onNext, onCloseQueue } = latest.current
      const action = resolvePlayerKey(key, {
        layer: onCloseQueue ? 'settings' : 'controls',
        prompt: 'none',
        isOnTimeline:
          document.activeElement?.matches('[data-tv-control="timeline"]') ===
          true,
        isScrubbing: scrub.target !== undefined,
      })
      if (!action) return
      event.preventDefault()
      if (event.repeat && action.type !== 'scrub') return
      if (action.type === 'scrub') scrub.move(action.direction, event.repeat)
      else if (action.type === 'commit-scrub') scrub.commit()
      else if (action.type === 'toggle') playbackControls.toggle()
      else if (action.type === 'play') playbackControls.play()
      else if (action.type === 'pause') playbackControls.pause()
      else if (action.type === 'next') onNext()
      else if (action.type === 'previous') playbackControls.seek(0)
      else if (action.type === 'close-settings') onCloseQueue?.()
      else leavePlayer()
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [])
}

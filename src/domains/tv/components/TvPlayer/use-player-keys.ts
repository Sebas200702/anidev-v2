/**
 * Binds the remote to the TV player.
 *
 * @module domains/tv/components/TvPlayer/use-player-keys
 * @remarks
 * Listens in the capture phase, before the focus engine: a key with an action
 * here is taken, the rest goes on and moves the focus.
 */
import { playbackControls } from '@player/services/coordinator'
import { readTvKey } from '@tv/focus'
import { type PlayerAction, resolvePlayerKey } from '@tv/player/key-action'
import { leavePlayer } from '@tv/player/navigate'
import { useEffect, useRef } from 'react'
import type { Layers } from './use-layers'
import type { TvPrompt } from './prompt'
import type { useScrub } from './use-scrub'

export interface PlayerKeysInput {
  layers: Layers
  scrub: ReturnType<typeof useScrub>
  prompt: TvPrompt | undefined
  onNext: () => void
  onPrevious: () => void
  /** Any key: an offer that left by itself comes back. */
  onActivity: () => void
}

const run = (
  action: PlayerAction,
  { layers, scrub, prompt, onNext, onPrevious }: PlayerKeysInput,
  isHeld: boolean
): void => {
  switch (action.type) {
    case 'toggle':
      playbackControls.toggle()
      return layers.showControls()
    case 'play':
      return playbackControls.play()
    case 'pause':
      playbackControls.pause()
      return layers.showControls()
    case 'scrub':
      if (layers.layer === 'video') layers.showControls('timeline')
      return scrub.move(action.direction, isHeld)
    case 'commit-scrub':
      return scrub.commit()
    case 'show-controls':
      return layers.showControls()
    case 'hide-controls':
      scrub.cancel()
      return layers.hideControls()
    case 'close-settings':
      return layers.closeSettings()
    case 'dismiss-prompt':
      return prompt?.onDismiss?.()
    case 'next':
      return onNext()
    case 'previous':
      return onPrevious()
    default:
      return leavePlayer()
  }
}

export const usePlayerKeys = (input: PlayerKeysInput): void => {
  const latest = useRef(input)
  latest.current = input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = readTvKey(event)
      if (!key) return
      const { layers, prompt, scrub, onActivity } = latest.current
      layers.touch()
      onActivity()
      const action = resolvePlayerKey(key, {
        layer: layers.layer,
        prompt: prompt?.kind ?? 'none',
        isOnTimeline:
          document.activeElement?.matches('[data-tv-control="timeline"]') ===
          true,
        isScrubbing: scrub.target !== undefined,
      })
      if (!action) return
      event.preventDefault()
      // A held key only seeks: repeating the rest would toggle or leave twice.
      if (event.repeat && action.type !== 'scrub') return
      run(action, latest.current, event.repeat)
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [])
}

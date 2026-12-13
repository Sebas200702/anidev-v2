/**
 * Keyboard shortcuts of the music player: `Alt+[` and `Alt+]` mark the A-B loop.
 *
 * @module domains/player/components/MediaShell/use-music-shortcuts
 * @remarks
 * Active only while a music track is current. Matched by physical key
 * (`BracketLeft`, `BracketRight`) because Alt changes the produced character
 * on many layouts; never inside inputs.
 */
import { musicExtrasControls } from '@player/services/music-extras'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { useEffect } from 'react'

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/** Binds the document-level key handler. */
export const useMusicShortcuts = (): void => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return
      if (isTyping(event.target)) return
      const point =
        { BracketLeft: 'a', BracketRight: 'b' }[event.code] ?? undefined
      if (!point) return
      if (selectCurrentItem(playerStore.getState())?.kind !== 'music') return
      event.preventDefault()
      musicExtrasControls.setLoopPoint(point as 'a' | 'b')
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
}

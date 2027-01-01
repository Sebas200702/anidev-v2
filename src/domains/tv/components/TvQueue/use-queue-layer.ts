/**
 * Opens and closes the queue of a song.
 *
 * @module domains/tv/components/TvQueue/use-queue-layer
 * @remarks
 * A history entry (`#queue`), like the settings of the video: many TV
 * browsers turn Back into a step back and never send a key.
 */
import { dispatch } from '@player/commands'
import { pushLayer } from '@tv/player/navigate'
import { useCallback, useEffect, useState } from 'react'

const HASH = '#queue'

const focusButton = (): void =>
  document
    .querySelector<HTMLElement>('[data-tv-player] [data-tv-control="queue"]')
    ?.focus({ preventScroll: true })

export const useQueueLayer = () => {
  const [isOpen, setIsOpen] = useState(false)
  const open = useCallback(() => {
    // Only once its entry exists: a Back before it would leave the page.
    void pushLayer(HASH).then(() => setIsOpen(true))
  }, [])
  const close = useCallback(() => {
    if (location.hash === HASH) history.back()
    else setIsOpen(false)
  }, [])
  const pick = useCallback(
    (uid: string) => {
      // The other song replaces this page, not the entry of the queue.
      window.addEventListener(
        'popstate',
        () => setTimeout(() => dispatch({ type: 'jumpTo', uid })),
        { once: true }
      )
      close()
    },
    [close]
  )
  useEffect(() => {
    const onPop = () => {
      if (location.hash !== HASH) setIsOpen(false)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    if (!isOpen) return
    return focusButton
  }, [isOpen])
  return { isOpen, open, close, pick }
}

/**
 * Binds the remote to the TV reader.
 *
 * @module domains/tv/components/TvReader/use-reader-remote
 * @remarks Capture phase, before the focus engine, as in the video player.
 */
import { getMangaSession } from '@player/services/manga-session'
import type { Layers } from '@tv/components/TvPlayer/use-layers'
import { readTvKey } from '@tv/focus'
import { leavePlayer } from '@tv/player/navigate'
import { type ReaderAction, resolveReaderKey } from '@tv/player/reader-key'
import { useEffect, useRef } from 'react'

export interface ReaderRemoteInput {
  layers: Layers
  hasPrompt: boolean
  onNext: () => void
  onPrevious: () => void
}

/** Share of the screen a press moves a strip: a bit stays as a reference. */
const SCROLL_SHARE = 0.7

/** Moves the strip; at its end the chapter ends, as turning a page does. */
const scrollStrip = (direction: -1 | 1, isHeld: boolean): void => {
  const strip = document.querySelector('[data-manga-scroll]')
  if (!strip) return
  const isAtEnd = strip.scrollTop + strip.clientHeight >= strip.scrollHeight - 2
  if (direction === 1 && isAtEnd) {
    const { controls, store } = getMangaSession()
    controls.seek(store.getState().total - 1)
    return controls.next()
  }
  strip.scrollBy({
    top: direction * strip.clientHeight * SCROLL_SHARE,
    behavior: isHeld ? 'instant' : 'smooth',
  })
}

const run = (
  action: ReaderAction,
  { layers, onNext, onPrevious }: ReaderRemoteInput,
  isHeld: boolean
): void => {
  const { controls } = getMangaSession()
  switch (action.type) {
    case 'next-page':
      return controls.next()
    case 'previous-page':
      return controls.previous()
    case 'scroll':
      return scrollStrip(action.direction, isHeld)
    case 'show-controls':
      return layers.showControls()
    case 'hide-controls':
      return layers.hideControls()
    case 'close-settings':
      return layers.closeSettings()
    case 'next-chapter':
      return onNext()
    case 'previous-chapter':
      return onPrevious()
    default:
      return leavePlayer()
  }
}

const REPEATABLE = new Set<ReaderAction['type']>([
  'next-page',
  'previous-page',
  'scroll',
])

export const useReaderRemote = (input: ReaderRemoteInput): void => {
  const latest = useRef(input)
  latest.current = input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = readTvKey(event)
      if (!key) return
      const { layers, hasPrompt } = latest.current
      const { reading } = getMangaSession().store.getState()
      layers.touch()
      const action = resolveReaderKey(key, {
        layer: layers.layer,
        hasPrompt,
        isStrip: reading.mode === 'vertical',
        direction: reading.direction,
      })
      if (!action) return
      event.preventDefault()
      if (event.repeat && !REPEATABLE.has(action.type)) return
      run(action, latest.current, event.repeat)
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [])
}

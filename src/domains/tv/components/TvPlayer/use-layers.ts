/**
 * Which layer of the TV player is on screen, and where its focus goes.
 *
 * @module domains/tv/components/TvPlayer/use-layers
 * @remarks
 * The controls leave by themselves while the video plays. The settings are a
 * history entry (`#settings`), because many TV browsers turn Back into a step
 * back in the history and never send a key.
 */
import { pushLayer } from '@tv/player/navigate'
import type { PlayerLayer } from '@tv/player/key-action'
import { useCallback, useEffect, useRef, useState } from 'react'

/** Silence after which the controls leave. */
const HIDE_MS = 5000
const SETTINGS_HASH = '#settings'

/** Control that takes the focus when the controls come up. */
export type ControlTarget = 'play' | 'timeline' | 'settings'

const focusOn = (selector: string): void =>
  document
    .querySelector<HTMLElement>(`[data-tv-player] ${selector}`)
    ?.focus({ preventScroll: true })

interface LayersOptions {
  /** Layer on screen when the page opens. */
  initial?: PlayerLayer
  /** Control that takes the focus unless another one is asked for. */
  first?: ControlTarget
}

/**
 * @param canHide - The video is playing and nothing is being chosen
 * @param promptId - Identity of what is offered over the bare video
 */
export const useLayers = (
  canHide: boolean,
  promptId: string | undefined,
  { initial = 'controls', first = 'play' }: LayersOptions = {}
) => {
  const [layer, setLayer] = useState<PlayerLayer>(initial)
  const [activity, setActivity] = useState(0)
  const target = useRef<ControlTarget>(first)

  const touch = useCallback(() => setActivity((count) => count + 1), [])
  const showControls = useCallback(
    (focus: ControlTarget = first) => {
      target.current = focus
      setLayer('controls')
      touch()
    },
    [touch, first]
  )
  const hideControls = useCallback(() => setLayer('video'), [])
  const openSettings = useCallback(() => {
    // Only once its entry exists: a Back before it would leave the page.
    void pushLayer(SETTINGS_HASH).then(() => setLayer('settings'))
  }, [])
  const closeSettings = useCallback(() => {
    if (location.hash === SETTINGS_HASH) history.back()
    else showControls('settings')
  }, [showControls])

  useEffect(() => {
    const onPop = () => {
      if (location.hash === SETTINGS_HASH) return
      setLayer((current) => {
        if (current !== 'settings') return current
        target.current = 'settings'
        return 'controls'
      })
      touch()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [touch])

  useEffect(() => {
    if (layer !== 'controls' || !canHide) return
    const timer = setTimeout(hideControls, HIDE_MS)
    return () => clearTimeout(timer)
  }, [layer, canHide, activity, hideControls])

  useEffect(() => {
    if (layer === 'controls') focusOn(`[data-tv-control="${target.current}"]`)
    else if (layer === 'settings') focusOn('[aria-checked="true"]')
    else if (promptId) focusOn('[data-tv-prompt] button')
    else (document.activeElement as HTMLElement | null)?.blur()
  }, [layer, promptId])

  return {
    layer,
    touch,
    showControls,
    hideControls,
    openSettings,
    closeSettings,
  }
}

export type Layers = ReturnType<typeof useLayers>

/**
 * The pointer on the TV player: a mouse, an air mouse or a virtual cursor.
 *
 * @module domains/tv/components/TvPlayer/use-pointer
 */
import { playbackControls } from '@player/services/coordinator'
import { useEffect, useRef } from 'react'
import type { Layers } from './use-layers'

export const usePointer = (layers: Layers): void => {
  const latest = useRef(layers)
  latest.current = layers
  useEffect(() => {
    const onMove = () => {
      if (latest.current.layer === 'video') latest.current.showControls()
      else latest.current.touch()
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element
      if (target.closest('button, a, [data-tv-trap]')) return
      const timeline = document.querySelector('[data-tv-control="timeline"]')
      if (timeline?.contains(target)) {
        const { left, width } = timeline.getBoundingClientRect()
        const duration = Number(timeline.getAttribute('aria-valuemax'))
        return playbackControls.seek(
          ((event.clientX - left) / width) * duration
        )
      }
      if (latest.current.layer === 'settings') latest.current.closeSettings()
      else playbackControls.toggle()
    }
    document.addEventListener('pointermove', onMove)
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('pointermove', onMove)
      document.removeEventListener('click', onClick)
    }
  }, [])
}

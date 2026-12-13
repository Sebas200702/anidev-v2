/**
 * Binds the episode `<video>` to the enhancement flow.
 *
 * @module domains/player/components/EnhanceHost/use-video-enhance
 * @remarks
 * Finds the engine's video on the surface (it is attached once and never
 * moved), follows the prefs, the surface size, new episodes and Remote
 * Playback. While the canvas is on screen the plain video stays underneath
 * but invisible, so Picture in Picture keeps showing the original picture.
 */
import { bindEnhancerSuspend, castController } from '@player/cast'
import { createVideoClock } from '@player/filters'
import {
  createVideoEnhance,
  patchEnhance,
  RESIZE_DEBOUNCE_MS,
  turnOffEnhance,
  useEnhanceRuntime,
  type VideoEnhance,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useEffect, useRef } from 'react'
import { createSuspendGate, type SuspendGate } from './suspend-gate'

const REMOTE_EVENTS = ['connecting', 'connect', 'disconnect'] as const

/** Runs the flow for the video on `surface`. */
export const useVideoEnhance = (surface: HTMLElement | null): void => {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const isRemote = useEnhanceRuntime((state) => state.isRemote)
  const flow = useRef<VideoEnhance | null>(null)
  const latest = useRef(settings)
  latest.current = settings
  const gate = useRef<SuspendGate | null>(null)

  useEffect(() => {
    if (!surface) return
    let stop = () => {}
    const bind = (video: HTMLVideoElement) => {
      const created = createVideoEnhance({
        video,
        host: surface,
        clock: createVideoClock(video),
        container: () => ({
          width: surface.clientWidth,
          height: surface.clientHeight,
        }),
        dpr: () => window.devicePixelRatio || 1,
        onActiveChange: (active) => video.classList.toggle('opacity-0', active),
        onAutoDisable: turnOffEnhance,
      })
      flow.current = created
      // Filters stay off while the picture is remote (Remote Playback) or cast.
      const suspendGate = createSuspendGate((value) => created.suspend(value))
      gate.current = suspendGate
      const stopCast = bindEnhancerSuspend(castController.store, {
        suspend: suspendGate.setCasting,
      })
      const resync = () => void created.sync(latest.current)
      let timer: ReturnType<typeof setTimeout> | undefined
      const onResize = () => {
        clearTimeout(timer)
        timer = setTimeout(resync, RESIZE_DEBOUNCE_MS)
      }
      const observer = new ResizeObserver(onResize)
      observer.observe(surface)
      video.addEventListener('loadedmetadata', resync)
      const remote = video.remote
      const onRemote = () =>
        patchEnhance({ isRemote: remote?.state !== 'disconnected' })
      for (const name of REMOTE_EVENTS) remote?.addEventListener(name, onRemote)
      resync()
      stop = () => {
        clearTimeout(timer)
        observer.disconnect()
        video.removeEventListener('loadedmetadata', resync)
        for (const name of REMOTE_EVENTS)
          remote?.removeEventListener(name, onRemote)
        stopCast()
        gate.current = null
        created.dispose()
        flow.current = null
      }
    }
    const find = () => surface.querySelector<HTMLVideoElement>('video')
    const existing = find()
    if (existing) bind(existing)
    const watcher = existing
      ? null
      : new MutationObserver(() => {
          const video = find()
          if (!video) return
          watcher?.disconnect()
          bind(video)
        })
    watcher?.observe(surface, { childList: true })
    return () => {
      watcher?.disconnect()
      stop()
    }
  }, [surface])

  useEffect(() => void flow.current?.sync(settings), [settings])
  useEffect(() => gate.current?.setRemote(isRemote), [isRemote])
}

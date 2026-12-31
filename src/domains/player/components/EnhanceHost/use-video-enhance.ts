/**
 * Binds the episode `<video>` to the enhancement flow.
 *
 * @module domains/player/components/EnhanceHost/use-video-enhance
 * @remarks
 * Finds the engine's video on the surface (it is attached once and never
 * moved), follows the prefs, the surface size, new episodes and Remote
 * Playback. While the canvas is on screen the plain video stays underneath
 * but invisible. Document Picture-in-Picture moves that video into another
 * window while the canvas would stay on the page, so the enhancement is
 * suspended (and the video made visible) for as long as the window is open.
 */
import { bindEnhancerSuspend, castController } from '@player/cast'
import {
  PIP_ENTER_EVENT,
  PIP_LEAVE_EVENT,
} from '@player/engines/episode/pip/constants'
import { createVideoClock } from '@player/filters'
import {
  createVideoEnhance,
  patchEnhance,
  RESIZE_DEBOUNCE_MS,
  turnOffEnhance,
  type VideoEnhance,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { watchOnBattery } from '@player/utils/battery'
import { useEffect, useRef } from 'react'
import { createSuspendGate } from './suspend-gate'

const REMOTE_EVENTS = ['connecting', 'connect', 'disconnect'] as const

/** Runs the flow for the video on `surface`. */
export const useVideoEnhance = (surface: HTMLElement | null): void => {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const flow = useRef<VideoEnhance | null>(null)
  const latest = useRef(settings)
  latest.current = settings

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
      const suspendGate = createSuspendGate(
        (value) => created.suspend(value),
        patchEnhance
      )
      const stopCast = bindEnhancerSuspend(castController.store, {
        suspend: suspendGate.setCasting,
      })
      const onPipEnter = () => suspendGate.setPip(true)
      const onPipLeave = () => suspendGate.setPip(false)
      // On battery the enhancement waits, if the viewer chose so.
      let isOnBattery = false
      const syncBattery = () =>
        suspendGate.setBattery(
          isOnBattery && playerStore.getState().prefs.saving.isEnhancePaused
        )
      const stopBattery = watchOnBattery((value) => {
        isOnBattery = value
        syncBattery()
      })
      const stopSaving = playerStore.subscribe((state, previous) => {
        if (
          state.prefs.saving.isEnhancePaused !==
          previous.prefs.saving.isEnhancePaused
        )
          syncBattery()
      })
      video.addEventListener(PIP_ENTER_EVENT, onPipEnter)
      video.addEventListener(PIP_LEAVE_EVENT, onPipLeave)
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
      const onRemote = () => {
        suspendGate.setRemote(remote?.state !== 'disconnected')
      }
      for (const name of REMOTE_EVENTS) remote?.addEventListener(name, onRemote)
      resync()
      stop = () => {
        clearTimeout(timer)
        observer.disconnect()
        video.removeEventListener('loadedmetadata', resync)
        for (const name of REMOTE_EVENTS)
          remote?.removeEventListener(name, onRemote)
        video.removeEventListener(PIP_ENTER_EVENT, onPipEnter)
        video.removeEventListener(PIP_LEAVE_EVENT, onPipLeave)
        stopCast()
        stopBattery()
        stopSaving()
        created.dispose()
        flow.current = null
        patchEnhance({ isRemote: false, isBatteryPaused: false })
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
}

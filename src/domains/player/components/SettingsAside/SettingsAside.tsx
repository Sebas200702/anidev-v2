/**
 * SettingsAside — the one settings panel of every player, store-connected.
 *
 * @module domains/player/components/SettingsAside/SettingsAside
 * @remarks
 * Mockup "Patrones" FIG D/E. From 768px it is a 420px aside over the video,
 * on the right (inside the dock frame, or the fullscreen overlay); on a
 * phone a sheet at the bottom, so the video stays in view. Esc and ✕ close
 * (resuming only what was playing), ⌫ goes back a level; focus enters the
 * panel on open and returns to the gear on close. Changes apply at once.
 */
import {
  closeSettings,
  popSettingsView,
  pushSettingsView,
  useSettingsAside,
} from '@player/services/settings-aside'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { SettingsAsideView } from './SettingsAsideView'
import type { SettingsTree } from './types'
import { useAsideKeys } from './use-aside-keys'
import { useAsideMotion } from './use-aside-motion'
import { useIsPhone } from './use-is-phone'

export interface SettingsAsideProps {
  tree: SettingsTree
  /** Dock frame, or the fullscreen overlay. */
  target: HTMLElement | null
}

export function SettingsAside({ tree, target }: Readonly<SettingsAsideProps>) {
  const isOpen = useSettingsAside((state) => state.isOpen)
  const stack = useSettingsAside((state) => state.stack)
  const motion = useAsideMotion(isOpen, stack)
  const view = motion.view
  const isPhone = useIsPhone()
  const panelRef = useRef<HTMLDialogElement>(null)
  useAsideKeys(isOpen)

  useEffect(() => {
    if (!isOpen) return
    panelRef.current?.focus({ preventScroll: true })
    return () =>
      document
        .querySelector<HTMLElement>('[data-settings-trigger]')
        ?.focus({ preventScroll: true })
  }, [isOpen])
  // A new level starts at its top, with focus on its first control.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per level
  useEffect(() => {
    panelRef.current
      ?.querySelector<HTMLElement>('[role="radio"], [role="switch"], button')
      ?.focus({ preventScroll: true })
  }, [view])

  const host = isPhone && !document.fullscreenElement ? document.body : target
  if (!motion.isShown || !host) return null
  return createPortal(
    <SettingsAsideView
      tree={tree}
      view={view}
      onOpen={pushSettingsView}
      onBack={popSettingsView}
      onClose={() => closeSettings()}
      panelRef={panelRef}
      isSheet={host === document.body}
      isOverBar={host !== document.body && document.fullscreenElement !== null}
      isClosing={motion.isClosing}
      direction={motion.direction}
    />,
    host
  )
}

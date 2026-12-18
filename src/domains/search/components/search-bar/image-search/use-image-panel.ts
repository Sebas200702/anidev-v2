/**
 * Behavior of the inline image-search panel (S27 b).
 *
 * @module domains/search/components/search-bar/image-search/use-image-panel
 * @remarks
 * Open state, Esc / outside click / camera button, focus in and back, a page
 * wide drop target for image files and Ctrl+V of an image. The decisions live
 * in `panel-logic`; this hook only binds them to the DOM.
 */
import { useEffect, useMemo, useReducer, useRef } from 'react'
import {
  type ClipboardLike,
  isOutsidePanel,
  panelReducer,
  readPastedImage,
} from './panel-logic'
import { createDropHandlers } from './use-image-drop'
import type { useImageSearch } from './use-image-search'

type Search = ReturnType<typeof useImageSearch>

const carriesFiles = (event: DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files')

/** Panel state, refs to wire and the toggle handler. */
export function useImagePanel(search: Search) {
  const [state, dispatch] = useReducer(panelReducer, {
    open: false,
    dragging: false,
  })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const latest = useRef(search)
  latest.current = search
  const wasOpen = useRef(false)

  const drop = useMemo(
    () =>
      createDropHandlers({
        setDragging: (on) => dispatch(on ? 'dragStart' : 'dragEnd'),
        onFile: (file) => latest.current.searchFile(file),
        onReject: (message) => latest.current.reject(message),
      }),
    []
  )

  useEffect(() => {
    const guarded = (handler: (event: DragEvent) => void) => (event: Event) => {
      if (carriesFiles(event as DragEvent)) handler(event as DragEvent)
    }
    const listeners = {
      dragenter: guarded(drop.onDragEnter),
      dragover: guarded(drop.onDragOver),
      dragleave: guarded(drop.onDragLeave),
      drop: guarded(drop.onDrop),
    }
    for (const [name, fn] of Object.entries(listeners)) {
      window.addEventListener(name, fn)
    }
    return () => {
      for (const [name, fn] of Object.entries(listeners)) {
        window.removeEventListener(name, fn)
      }
    }
  }, [drop])

  useEffect(() => {
    if (!state.open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      dispatch('close')
      triggerRef.current?.focus()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (isOutsidePanel(event.target, [panelRef.current, triggerRef.current]))
        dispatch('close')
    }
    const onPaste = (event: ClipboardEvent) => {
      const image = readPastedImage(event.clipboardData as ClipboardLike | null)
      if (!image) return
      event.preventDefault()
      latest.current.searchFile(image)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('paste', onPaste)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('paste', onPaste)
    }
  }, [state.open])

  useEffect(() => {
    if (state.open && !wasOpen.current) {
      panelRef.current
        ?.querySelector<HTMLElement>('[data-panel-focus]')
        ?.focus()
    }
    wasOpen.current = state.open
  }, [state.open])

  const toggle = () => {
    const closing = state.open
    dispatch('toggle')
    if (closing) triggerRef.current?.focus()
  }

  return { ...state, triggerRef, panelRef, toggle }
}

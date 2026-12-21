/**
 * Behavior of the inline image-search panel (S27 b).
 *
 * @module domains/search/components/search-bar/image-search/use-image-panel
 * @remarks
 * Open state, Esc / outside click / camera button, focus in and back, the
 * search bar as the only drop target for image files (a subtle `data-dropping`
 * state, no overlay), the state event the chip listens to and Ctrl+V. The decisions live
 * in `panel-logic`; this hook only binds them to the DOM.
 */
import { useEffect, useMemo, useReducer, useRef } from 'react'
import {
  type ClipboardLike,
  createDropRouter,
  isOutsidePanel,
  panelReducer,
  readPastedImage,
} from './panel-logic'
import { IMAGE_STATE_EVENT, type ImageStateDetail } from './chip-logic'
import type { useImageSearch } from './use-image-search'

type Search = ReturnType<typeof useImageSearch>

const BAR_SELECTOR = '[data-image-drop]'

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
      createDropRouter(
        () => [
          triggerRef.current?.closest(BAR_SELECTOR) ?? null,
          panelRef.current,
        ],
        {
          setDragging: (on) => dispatch(on ? 'dragStart' : 'dragEnd'),
          onFile: (file) => latest.current.searchFile(file),
          onReject: (message) => latest.current.reject(message),
        }
      ),
    []
  )

  useEffect(() => {
    const listeners = {
      dragenter: (event: Event) => drop.onDragEnter(event as DragEvent),
      dragover: (event: Event) => drop.onDragOver(event as DragEvent),
      dragleave: (event: Event) => drop.onDragLeave(event as DragEvent),
      drop: (event: Event) => drop.onDrop(event as DragEvent),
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

  const { loading, error, previewUrl } = search
  useEffect(() => {
    const bar = triggerRef.current?.closest(BAR_SELECTOR)
    bar?.setAttribute('data-dropping', state.dragging ? 'true' : 'false')
    const detail: ImageStateDetail = {
      dropping: state.dragging,
      loading,
      previewUrl: loading ? previewUrl : null,
    }
    window.dispatchEvent(new CustomEvent(IMAGE_STATE_EVENT, { detail }))
  }, [state.dragging, loading, previewUrl])

  // The popover closes on submit and comes back to show a failure.
  useEffect(() => {
    if (loading) dispatch('close')
  }, [loading])
  useEffect(() => {
    if (error) dispatch('open')
  }, [error])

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

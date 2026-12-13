/**
 * Drag-to-reorder of the upcoming rows (Pointer Events).
 *
 * @module domains/player/components/QueueColumn/use-queue-drag
 * @remarks
 * The grip starts the drag; the row follows the pointer through the `--dy`
 * CSS variable (no re-render per move) while React only re-renders when the
 * drop slot changes. A frame loop scrolls the nearest scrollable ancestor
 * near its edges. Escape or a cancelled pointer drops nothing.
 */
import { getDropIndex, getScrollStep } from '@player/utils/queue-reorder'
import {
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

/** State of an active drag. */
export interface DragState {
  uid: string
  /** Slot among the other rows where the row would land. */
  over: number
  /** Where the row started, in viewport px. */
  rect: { x: number; y: number; w: number; h: number }
}

const getScrollParent = (element: HTMLElement): HTMLElement | undefined => {
  for (let node = element.parentElement; node; node = node.parentElement)
    if (/(auto|scroll)/.test(getComputedStyle(node).overflowY)) return node
  return undefined
}

/**
 * Wires the grips inside `listRef`.
 *
 * @param onMove - Called with the row and its final index among the upcoming rows
 */
export const useQueueDrag = (
  listRef: RefObject<HTMLElement | null>,
  onMove: (uid: string, upcomingIndex: number) => void
) => {
  const [drag, setDrag] = useState<DragState>()
  const stop = useRef<() => void>(() => {})
  useEffect(() => () => stop.current(), [])

  const onGripDown = useCallback(
    (event: PointerEvent<HTMLElement>, uid: string) => {
      const row = event.currentTarget.closest<HTMLElement>('[data-queue-row]')
      const list = listRef.current
      if (event.button !== 0 || !row || !list) return
      const box = row.getBoundingClientRect()
      const grab = event.clientY - box.top
      const scroller = getScrollParent(list)
      let pointerY = event.clientY
      let over = -1
      let frame = 0
      const others = () =>
        [...list.querySelectorAll<HTMLElement>('[data-queue-row]')].filter(
          (node) => node !== row
        )

      const update = () => {
        row.style.setProperty('--dy', `${pointerY - grab - box.top}px`)
        const middles = others().map((node) => {
          const rect = node.getBoundingClientRect()
          return rect.top + rect.height / 2
        })
        const next = getDropIndex(middles, pointerY)
        if (next === over) return
        over = next
        setDrag({
          uid,
          over,
          rect: { x: box.left, y: box.top, w: box.width, h: box.height },
        })
      }
      const loop = () => {
        const area = scroller?.getBoundingClientRect()
        const step = getScrollStep(
          pointerY,
          area?.top ?? 0,
          area?.bottom ?? window.innerHeight
        )
        if (step !== 0) {
          if (scroller) scroller.scrollBy(0, step)
          else window.scrollBy(0, step)
          update()
        }
        frame = requestAnimationFrame(loop)
      }
      const finish = (isDrop: boolean) => {
        stop.current()
        setDrag(undefined)
        if (isDrop && over >= 0) onMove(uid, over)
      }
      const onPointerMove = (move: globalThis.PointerEvent) => {
        pointerY = move.clientY
        update()
      }
      const onUp = () => finish(true)
      const onCancel = () => finish(false)
      const onKey = (key: KeyboardEvent) => {
        if (key.key === 'Escape') onCancel()
      }
      stop.current = () => {
        cancelAnimationFrame(frame)
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onCancel)
        window.removeEventListener('keydown', onKey)
        stop.current = () => {}
      }
      event.preventDefault()
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onCancel)
      window.addEventListener('keydown', onKey)
      frame = requestAnimationFrame(loop)
      update()
    },
    [listRef, onMove]
  )

  return { drag, onGripDown }
}

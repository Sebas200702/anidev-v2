/**
 * Pointer and keyboard seeking state of the {@link Timeline}.
 *
 * @module domains/player/components/Timeline/useTimelineSeek
 * @remarks A drag only moves the playhead locally; the seek commits once, on
 * release. A cancelled gesture reverts to the real position.
 */
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useRef,
  useState,
} from 'react'

const KEY_STEP_SECONDS = 5

const clamp = (value: number) => Math.min(Math.max(value, 0), 1)

/** Share (0-1) of a section filled when the playhead is at `ratio`. */
export const getFill = (ratio: number, start: number, size: number) =>
  size <= 0 ? 0 : clamp((ratio - start) / size)

interface SeekOptions {
  position: number
  duration: number
  renderPreview?: (seconds: number) => ReactNode
  onSeek: (seconds: number) => void
}

export const useTimelineSeek = ({
  position,
  duration,
  renderPreview,
  onSeek,
}: SeekOptions) => {
  const trackRef = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  /** Ratio under an ongoing drag; `null` when not dragging. */
  const [drag, setDrag] = useState<number | null>(null)
  const dragRef = useRef<number | null>(null)
  const isSeekable = duration > 0
  const ratio = drag ?? (duration > 0 ? clamp(position / duration) : 0)

  const ratioAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || !isSeekable) return null
    return clamp((clientX - rect.left) / rect.width)
  }
  const setDragRatio = (value: number | null) => {
    dragRef.current = value
    setDrag(value)
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragRatio(ratioAt(event.clientX))
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const next = ratioAt(event.clientX)
    if (renderPreview && next !== null) setHover(next)
    if (event.buttons === 1 && dragRef.current !== null && next !== null)
      setDragRatio(next)
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current === null) return
    const final = ratioAt(event.clientX) ?? dragRef.current
    setDragRatio(null)
    onSeek(final * duration)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = {
      ArrowLeft: position - KEY_STEP_SECONDS,
      ArrowRight: position + KEY_STEP_SECONDS,
      Home: 0,
      End: duration,
    }[event.key]
    if (target === undefined || !isSeekable) return
    event.preventDefault()
    onSeek(Math.min(Math.max(target, 0), duration))
  }

  return {
    trackRef,
    hover,
    ratio,
    isSeekable,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onKeyDown,
    cancelDrag: () => setDragRatio(null),
    leaveHover: () => setHover(null),
  }
}

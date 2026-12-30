/**
 * Drag and drop of image files onto a drop target (S26).
 *
 * @module domains/search/components/search-bar/image-search/use-image-drop
 * @remarks
 * The logic lives in plain functions ({@link pickDroppedImage},
 * {@link createDropHandlers}) so it is testable without a DOM; the hook only
 * binds them to React state. Only image files count: anything else is
 * rejected with a message and never starts a search.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useMemo, useRef, useState } from 'react'
import { ACCEPTED_MIME_TYPES } from './constants'

/** Message shown when the dropped item is not a usable image. */
export const DROP_REJECT_MESSAGE =
  'Drop an image file (JPEG, PNG, or WebP) to search.'

/** The slice of a drag event the handlers read. */
export type DropEventLike = {
  preventDefault: () => void
  dataTransfer: {
    files: ArrayLike<File>
    types: ArrayLike<string>
    dropEffect: string
  } | null
}

/** Handlers to spread on the drop target. */
export type DropHandlers = {
  onDragEnter: (event: DropEventLike) => void
  onDragOver: (event: DropEventLike) => void
  onDragLeave: (event: DropEventLike) => void
  onDrop: (event: DropEventLike) => void
}

/** First accepted image of a drop, or the reason there is none. */
export function pickDroppedImage(
  files: ArrayLike<File> | null | undefined
): { file: File } | { error: string } {
  for (const file of Array.from(files ?? [])) {
    if (ACCEPTED_MIME_TYPES.has(file.type)) return { file }
  }
  return { error: DROP_REJECT_MESSAGE }
}

const carriesFiles = (event: DropEventLike) =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files')

type Options = {
  setDragging: (isDragging: boolean) => void
  onFile: (file: File) => void
  onReject: (message: string) => void
}

/**
 * Handlers with a nesting counter: `dragleave` also fires when the pointer
 * moves onto a child, so the target is only left when the depth is back to 0.
 */
export function createDropHandlers(options: Options): DropHandlers {
  let depth = 0
  return {
    onDragEnter(event) {
      if (!carriesFiles(event)) return
      event.preventDefault()
      depth += 1
      options.setDragging(true)
    },
    onDragOver(event) {
      if (!carriesFiles(event)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    },
    onDragLeave(event) {
      if (!carriesFiles(event) && depth === 0) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) options.setDragging(false)
    },
    onDrop(event) {
      event.preventDefault()
      depth = 0
      options.setDragging(false)
      const picked = pickDroppedImage(event.dataTransfer?.files)
      if ('file' in picked) options.onFile(picked.file)
      else options.onReject(clientText(picked.error))
    },
  }
}

/** `isDragging` plus the handlers of one drop target. */
export function useImageDrop(options: Omit<Options, 'setDragging'>) {
  const [isDragging, setIsDragging] = useState(false)
  const latest = useRef(options)
  latest.current = options
  const handlers = useMemo(
    () =>
      createDropHandlers({
        setDragging: setIsDragging,
        onFile: (file) => latest.current.onFile(file),
        onReject: (message) => latest.current.onReject(message),
      }),
    []
  )
  return { isDragging, handlers }
}

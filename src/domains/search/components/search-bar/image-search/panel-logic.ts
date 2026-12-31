/**
 * Pure logic of the inline image-search panel (S27 b).
 *
 * @module domains/search/components/search-bar/image-search/panel-logic
 * @remarks
 * No React and no DOM: open/close state, the outside-click test, the paste
 * reader and the search-then-navigate flow, so each is testable on its own.
 */
import { clientText } from '@shared/i18n/translate/client'
import { ACCEPTED_MIME_TYPES } from './constants'
import type { SubmitOutcome } from './submit-image-search'
import {
  type DropEventLike,
  type DropHandlers,
  createDropHandlers,
} from './use-image-drop'

/** Shown when the submit has neither a file nor a link. */
export const EMPTY_INPUT_MESSAGE =
  'Upload an image or paste an image URL to search.'

/** Shown when the API answered without a result page to open. */
export const NO_RESULT_PAGE_MESSAGE =
  'Could not open the results. Please try again.'

/** Open state of the panel and whether a file is being dragged over. */
export type PanelState = { open: boolean; dragging: boolean }

/** Transitions of {@link PanelState}. */
export type PanelAction = 'toggle' | 'open' | 'close' | 'dragStart' | 'dragEnd'

/** Next panel state: camera button, Esc / outside click, page drag. */
export function panelReducer(
  state: PanelState,
  action: PanelAction
): PanelState {
  switch (action) {
    case 'toggle':
      return { open: !state.open, dragging: false }
    case 'open':
      return { ...state, open: true }
    case 'close':
      return { open: false, dragging: false }
    case 'dragStart':
      return { ...state, dragging: true }
    case 'dragEnd':
      return { ...state, dragging: false }
  }
}

/** True when `target` is inside none of `nodes` (panel and camera button). */
export function isOutsidePanel(
  target: unknown,
  nodes: ReadonlyArray<{ contains: (node: never) => boolean } | null>
): boolean {
  return !nodes.some((node) => node?.contains(target as never))
}

/** The slice of a clipboard the paste reader needs. */
export type ClipboardLike = {
  files?: ArrayLike<File> | null
  items?: ArrayLike<{
    kind: string
    type: string
    getAsFile: () => File | null
  }> | null
}

/** The pasted image, or `null` (plain text keeps pasting into the field). */
export function readPastedImage(clipboard: ClipboardLike | null): File | null {
  if (!clipboard) return null
  for (const file of Array.from(clipboard.files ?? [])) {
    if (ACCEPTED_MIME_TYPES.has(file.type)) return file
  }
  for (const item of Array.from(clipboard.items ?? [])) {
    if (item.kind !== 'file' || !ACCEPTED_MIME_TYPES.has(item.type)) continue
    const file = item.getAsFile()
    if (file) return file
  }
  return null
}

/** Collaborators of {@link searchAndNavigate}, injected for tests. */
export type SearchDeps = {
  submit: (input: { file: File | null; url: string }) => Promise<SubmitOutcome>
  navigate: (href: string) => Promise<void> | void
  href: (id: string) => string
  /** Keeps the query thumbnail under the result id before navigating. */
  saveThumbnail?: (id: string) => Promise<void> | void
}

/** Searches, then opens the results page; otherwise returns the message. */
export async function searchAndNavigate(
  input: { file: File | null; url: string },
  deps: SearchDeps
): Promise<{ ok: true } | { error: string }> {
  const url = input.url.trim()
  if (!input.file && !url) return { error: clientText(EMPTY_INPUT_MESSAGE) }
  const outcome = await deps.submit({ file: input.file, url })
  if ('error' in outcome) return { error: outcome.error }
  if (!outcome.id) return { error: clientText(NO_RESULT_PAGE_MESSAGE) }
  try {
    await deps.saveThumbnail?.(outcome.id)
  } catch {
    // the chip falls back to the camera icon
  }
  try {
    await deps.navigate(deps.href(outcome.id))
  } catch {
    return { error: clientText(NO_RESULT_PAGE_MESSAGE) }
  }
  return { ok: true }
}

/** What {@link createDropRouter} needs from the drop state. */
type RouterOptions = Parameters<typeof createDropHandlers>[0]

const carriesFiles = (event: DropEventLike) =>
  Array.from(event.dataTransfer?.types ?? []).includes('Files')

/**
 * Drop handlers for `window`: only a drop on the bar (or the popover)
 * searches; anywhere else is ignored, but a file drag is still cancelled so
 * the browser does not open the image in the tab.
 */
export function createDropRouter(
  getTargets: () => ReadonlyArray<{
    contains: (node: never) => boolean
  } | null>,
  options: RouterOptions
): DropHandlers {
  const inner = createDropHandlers(options)
  const route =
    (name: keyof DropHandlers) =>
    (event: DropEventLike & { target?: unknown }) => {
      if (!carriesFiles(event)) return
      if (isOutsidePanel(event.target, getTargets())) {
        if (name === 'onDragOver' || name === 'onDrop') event.preventDefault()
        return
      }
      inner[name](event)
    }
  return {
    onDragEnter: route('onDragEnter'),
    onDragOver: route('onDragOver'),
    onDragLeave: route('onDragLeave'),
    onDrop: route('onDrop'),
  }
}

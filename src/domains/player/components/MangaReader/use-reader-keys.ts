/**
 * Keyboard navigation of the reader.
 *
 * @module domains/player/components/MangaReader/use-reader-keys
 * @remarks
 * Arrows follow the reading direction, Space / Shift+Space turn pages, `W`,
 * `H` and `1` choose the fit, `+` / `-` zoom, `T` toggles the thumbnails and
 * `F` fullscreen. The handler listens on the reader root (it needs focus),
 * so typing in other fields never turns pages.
 */
import { getMangaSession } from '@player/services/manga-session'
import { resolveNavKey } from '@player/utils/manga-view'
import { toggleImmersive } from './immersive'

const FIT_KEYS = { w: 'width', h: 'height', '1': 'original' } as const
const ZOOM_STEP = 0.5

/** `onKeyDown` handler for the reader root. */
export const handleReaderKey = (
  event: Pick<
    KeyboardEvent,
    'altKey' | 'ctrlKey' | 'key' | 'metaKey' | 'preventDefault' | 'shiftKey'
  > & { target?: EventTarget | null }
): void => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  // The chapter list sits inside the reader and handles its own keys.
  const target = event.target as Element | null | undefined
  if (target?.closest?.('[data-manga-chapters]')) return
  const { controls, store } = getMangaSession()
  const { direction } = store.getState().reading
  const action = resolveNavKey(event.key, event.shiftKey, direction)
  const key = event.key.toLowerCase()
  const { zoom } = store.getState()
  if (action) controls[action]()
  else if (key in FIT_KEYS) {
    controls.setFit(FIT_KEYS[key as keyof typeof FIT_KEYS])
  } else if (key === 't') controls.toggleTray()
  else if (key === 'f') toggleImmersive()
  else if (key === 'escape') controls.setMenu(null)
  else if (key === '+' || key === '=') controls.setZoom(zoom + ZOOM_STEP)
  else if (key === '-') controls.setZoom(Math.max(1, zoom - ZOOM_STEP))
  else return
  event.preventDefault()
}

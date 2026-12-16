/**
 * Shows an image in the {@link ImageViewer} stage, reusing the page's copy.
 *
 * @module shared/components/image-viewer/loader
 * @remarks
 * The thumbnail that was clicked is already loaded, so it is shown at once
 * and the full-size file replaces it when ready, with no loading screen. Only
 * an image the page has not loaded yet shows the loading state.
 */
import type { StageState, ViewerItem } from './types'

interface ImageLoaderOptions {
  image: HTMLImageElement
  setState: (state: StageState) => void
  /** The stage image changed size; re-clamp the view. */
  onResize: () => void
  onError: () => void
}

/** Loads one image at a time; a newer `load` or `stop` drops the older one. */
export interface ImageLoader {
  load: (item: ViewerItem) => void
  stop: () => void
}

/** Creates the loader of one viewing session. */
export const createImageLoader = ({
  image,
  setState,
  onResize,
  onError,
}: ImageLoaderOptions): ImageLoader => {
  const loaded = new Set<string>()
  let token = 0

  const paint = (src: string, isPreview: boolean) => {
    image.toggleAttribute('data-preview', isPreview)
    image.src = src
  }

  const upgrade = async (src: string, own: number) => {
    const full = new Image()
    full.src = src
    // On failure the preview stays: it is better than an error.
    const isLoaded = await full.decode().then(
      () => true,
      () => false
    )
    if (!isLoaded || own !== token) return
    paint(src, false)
    onResize()
  }

  const load = ({ src, previewSrc }: ViewerItem) => {
    token += 1
    const own = token
    const preview = loaded.has(src) ? undefined : previewSrc
    setState('loading')
    image.onload = () => {
      if (own !== token) return
      if (!image.hasAttribute('data-preview')) loaded.add(src)
      setState('ready')
    }
    image.onerror = () => {
      if (own !== token) return
      if (image.hasAttribute('data-preview')) return paint(src, false)
      setState('error')
      onError()
    }
    paint(preview ?? src, preview !== undefined)
    if (image.complete && image.naturalWidth > 0) setState('ready')
    if (preview) void upgrade(src, own)
  }

  const stop = () => {
    token += 1
    image.removeAttribute('data-preview')
    image.removeAttribute('src')
  }

  return { load, stop }
}

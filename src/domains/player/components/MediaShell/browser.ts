/**
 * Browser-only helpers of the shell: client navigation and fullscreen.
 *
 * @module domains/player/components/MediaShell/browser
 * @remarks
 * Fullscreen is requested on the media layer, so the shell's own controls
 * (rendered inside the layer while fullscreen) stay visible.
 */

/** Client-side navigation through Astro's router, with a plain fallback. */
export const navigateTo = async (href: string): Promise<void> => {
  try {
    const { navigate } = await import('astro:transitions/client')
    await navigate(href)
  } catch {
    window.location.assign(href)
  }
}

/** The media layer element. */
export const getMediaLayer = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-media-layer]')

/** Whether the media layer is the fullscreen element. */
export const isLayerFullscreen = (): boolean =>
  document.fullscreenElement !== null &&
  document.fullscreenElement === getMediaLayer()

/** Enters or leaves fullscreen on the media layer. */
export const toggleFullscreen = (): void => {
  const request = document.fullscreenElement
    ? document.exitFullscreen()
    : getMediaLayer()?.requestFullscreen()
  request?.catch(() => undefined)
}

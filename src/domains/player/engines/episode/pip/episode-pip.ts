/**
 * Browser binding of Document Picture-in-Picture for the episode engine.
 *
 * @module domains/player/engines/episode/pip/episode-pip
 */
import { buildPipUi } from './ui'
import type { DocumentPip, DocumentPipApi } from './types'
import { createDocumentPip, hasDocumentPip } from './util'

/**
 * @param video - The engine's element
 * @param getHome - Where the video lives on the page, to bring it back
 * @returns The controller, or `undefined` when the browser has no Document PiP
 */
export const createEpisodePip = (
  video: HTMLVideoElement,
  getHome: () => Element | null | undefined
): DocumentPip | undefined => {
  const api = (
    typeof window === 'undefined'
      ? undefined
      : (window as unknown as { documentPictureInPicture?: DocumentPipApi })
          .documentPictureInPicture
  ) as DocumentPipApi | undefined
  if (!api || !hasDocumentPip(window)) return undefined
  let stage: HTMLElement | undefined
  return createDocumentPip({
    api,
    video,
    mount(win) {
      const ui = buildPipUi(win, video)
      stage = ui.stage
      return ui
    },
    moveVideo: () => {
      // The enhancer hides the plain video under its canvas; the canvas stays
      // on the page, so inside the window the video must always be visible.
      video.classList.remove('opacity-0')
      stage?.prepend(video)
    },
    restoreVideo: () => getHome()?.append(video),
  })
}

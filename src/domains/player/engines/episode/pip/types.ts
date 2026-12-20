/**
 * Shapes of the Document Picture-in-Picture integration (E8).
 *
 * @module domains/player/engines/episode/pip/types
 */

/** The part of the pop-up window the integration uses. */
export interface PipWindowLike {
  document: Document
  addEventListener(type: 'pagehide', handler: () => void): void
  close(): void
}

/** `window.documentPictureInPicture` (Chromium). */
export interface DocumentPipApi {
  requestWindow(options?: {
    width?: number
    height?: number
  }): Promise<PipWindowLike>
}

/** What the mounted pop-up UI gives back. */
interface PipUi {
  dispose(): void
}

/** Collaborators of `createDocumentPip`, replaced in tests. */
export interface DocumentPipDeps {
  api: DocumentPipApi
  video: HTMLVideoElement
  /** Builds the minimal controls inside the pop-up window. */
  mount(win: PipWindowLike): PipUi
  /** Moves the video into the pop-up window. */
  moveVideo(win: PipWindowLike): void
  /** Puts the video back where it was. */
  restoreVideo(): void
}

/** Controller of one Document PiP session at a time. */
export interface DocumentPip {
  /** Opens the window; `false` when the browser refused it. */
  open(): Promise<boolean>
  /** Opens when closed, closes when open. */
  toggle(): Promise<boolean>
  isOpen(): boolean
  /** Closes the window when open; a no-op otherwise. */
  close(): void
}

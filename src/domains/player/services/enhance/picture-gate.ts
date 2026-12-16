/**
 * Decides when the enhancement canvas replaces the plain video.
 *
 * @module domains/player/services/enhance/picture-gate
 * @remarks
 * A canvas drawn before the video has decoded a frame is black, and the
 * plain video is hidden while the canvas is on screen. The gate therefore
 * shows the canvas only while the enhancer is engaged AND the video has a
 * picture; otherwise the canvas is hidden and the plain video shows.
 */

const READY_STATE_CURRENT_DATA = 2
/** Video events after which a new picture may be available. */
const PICTURE_EVENTS = ['loadeddata', 'seeked', 'canplay'] as const

/** Dependencies of {@link createPictureGate}. */
export interface PictureGateDeps {
  video: HTMLVideoElement
  canvas: () => Pick<HTMLCanvasElement, 'hidden'> | undefined
  /** Fired when the canvas is shown or hidden. */
  onChange: (shown: boolean) => void
  /** Fired when a new picture may be available (redraw the canvas). */
  onPicture: () => void
}

/** Controls returned by {@link createPictureGate}. */
export interface PictureGate {
  setEngaged(engaged: boolean): void
  watch(watching: boolean): void
  reset(): void
}

/** Creates the gate for one video and its canvas. */
export function createPictureGate(deps: PictureGateDeps): PictureGate {
  const { video } = deps
  let engaged = false
  let shown = false
  let watching = false

  const refresh = () => {
    const next =
      engaged &&
      video.readyState >= READY_STATE_CURRENT_DATA &&
      video.videoWidth > 0
    const canvas = deps.canvas()
    if (canvas) canvas.hidden = !next
    if (next === shown) return
    shown = next
    deps.onChange(next)
  }

  const onPicture = () => {
    if (engaged) deps.onPicture()
    refresh()
  }

  return {
    setEngaged(next) {
      engaged = next
      refresh()
    },
    watch(next) {
      if (next === watching) return
      watching = next
      const method = next ? 'addEventListener' : 'removeEventListener'
      for (const name of PICTURE_EVENTS) video[method](name, onPicture)
      video[method]('emptied', refresh)
    },
    reset() {
      engaged = false
      shown = false
    },
  }
}

/**
 * Slides the {@link ImageViewer} from one image to the next.
 *
 * @module shared/components/image-viewer/slider
 * @remarks
 * Moves the image with the `translate` property, so it never fights the
 * zoom/pan/rotation that {@link createViewState} writes to `transform`.
 */
import { SLIDE_MS, SWIPE_PX } from './constants'

interface SliderOptions {
  stage: HTMLElement
  image: HTMLImageElement
  /** False when there is no other image to go to. */
  isEnabled: boolean
  /** Goes to the next (`1`) or previous (`-1`) image. */
  step: (direction: 1 | -1) => void
}

export interface Slider {
  /** The image follows the finger. */
  drag: (dx: number) => void
  /** The finger left: changes image past {@link SWIPE_PX}, else moves back. */
  release: (dx: number) => void
  /** Animates a change. Call it before the image gets its new source. */
  slide: (direction: 1 | -1) => void
}

const TIMING = { duration: SLIDE_MS, easing: 'ease-out' }

const isMotionReduced = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** A still copy of the image, exactly over it, to slide out. */
const createGhost = (image: HTMLImageElement): HTMLImageElement => {
  const ghost = image.cloneNode() as HTMLImageElement
  ghost.removeAttribute('data-viewer-image')
  ghost.alt = ''
  ghost.decoding = 'sync'
  Object.assign(ghost.style, {
    position: 'absolute',
    left: `${image.offsetLeft}px`,
    top: `${image.offsetTop}px`,
    width: `${image.offsetWidth}px`,
    height: `${image.offsetHeight}px`,
    opacity: '1',
    pointerEvents: 'none',
  })
  return ghost
}

/** Creates the slider of one viewing session. */
export const createSlider = (options: SliderOptions): Slider => {
  const { stage, image, isEnabled, step } = options
  let entering: Animation | undefined

  const moveFrom = (from: string) => {
    entering?.cancel()
    image.style.translate = ''
    if (isMotionReduced()) return
    entering = image.animate(
      [{ translate: from }, { translate: '0px' }],
      TIMING
    )
  }

  const slide = (direction: 1 | -1) => {
    const width = stage.clientWidth
    if (image.offsetWidth > 0 && !isMotionReduced()) {
      const ghost = createGhost(image)
      const from = image.style.translate || '0px'
      stage.append(ghost)
      ghost.animate(
        [{ translate: from }, { translate: `${-direction * width}px` }],
        { ...TIMING, fill: 'forwards' }
      ).onfinish = () => ghost.remove()
    }
    moveFrom(`${direction * width}px`)
  }

  const drag = (dx: number) => {
    if (!isEnabled) return
    entering?.cancel()
    image.style.translate = `${dx}px`
  }

  const release = (dx: number) => {
    if (!isEnabled) return
    if (Math.abs(dx) >= SWIPE_PX) step(dx < 0 ? 1 : -1)
    else moveFrom(`${dx}px`)
  }

  return { drag, release, slide }
}

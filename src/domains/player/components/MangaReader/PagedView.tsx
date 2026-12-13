/**
 * PagedView — single and double page reading with zoom, pan and animation.
 *
 * @module domains/player/components/MangaReader/PagedView
 * @remarks
 * The page (or spread) is sized by the fit mode, then scaled by the zoom
 * and panned with a transform. Turning a page plays the selected animation
 * on the entering page with the Web Animations API, skipped under reduced
 * motion. Taps follow the 30/40/30 zones, flipped for RTL.
 */
import { getMangaControls, useMangaSession } from './use-manga-session'
import {
  composeMotionTransform,
  getPageMotion,
  resolveAnimation,
} from '@player/utils/manga-animation'
import { buildCropScale, buildVisualFilter } from '@player/utils/manga-visual'
import { getVisibleIndices, resolveTapZone } from '@player/utils/manga-view'
import {
  canPan,
  fitScale,
  getSpreadSize,
  getViewportRect,
} from '@player/utils/manga-zoom'
import { useEffect, useRef } from 'react'
import { OriginalSizeHint } from './OriginalSizeHint'
import { PageImage } from './PageImage'
import { ZoomMinimap } from './ZoomMinimap'
import { useElementSize, useReducedMotion } from './use-element-size'
import { useZoomPan } from './use-zoom-pan'

/** Paged reading surface. */
export function PagedView() {
  const state = useMangaSession((s) => s)
  const controls = getMangaControls()
  const viewportRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const isFirst = useRef(true)
  const viewport = useElementSize(viewportRef)
  const isReduced = useReducedMotion()
  const { reading, pages } = state
  const visible = getVisibleIndices(state.position, reading.mode, pages)
  const shown = visible.flatMap((index) => pages[index] ?? [])
  const natural = getSpreadSize(shown)
  const scale = fitScale(state.fit, viewport, natural)
  const content = {
    width: natural.width * scale,
    height: natural.height * scale,
  }
  const filter = buildVisualFilter(state.visual)
  const isPannable = canPan(viewport, content, state.zoom)

  const { pan, handlers } = useZoomPan({
    viewportRef,
    viewport,
    content,
    zoom: state.zoom,
    anchorKey: `${state.position}:${state.fit}:${reading.mode}`,
    onZoom: controls.setZoom,
    getZone: (x, width) => resolveTapZone(x, width, reading.direction),
    onTap: (zone) => {
      if (zone === 'next') controls.next()
      else if (zone === 'previous') controls.previous()
      else controls.toggleChrome()
    },
  })

  const baseTransform = `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${state.zoom})`

  // biome-ignore lint/correctness/useExhaustiveDependencies: animate on turns only
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false
      return
    }
    const animation = resolveAnimation(state.animation, isReduced)
    const motion = getPageMotion(animation, state.lastStep, reading.direction)
    if (motion.durationMs === 0) return
    pageRef.current?.animate(
      [
        {
          transform: composeMotionTransform(baseTransform, motion.enterFrom),
          opacity: motion.enterFromOpacity,
        },
        { transform: baseTransform, opacity: 1 },
      ],
      { duration: motion.durationMs, easing: 'ease-out' }
    )
  }, [state.position])

  return (
    <>
      <div
        ref={viewportRef}
        data-manga-viewport
        {...handlers}
        className={`relative size-full touch-none overflow-hidden ${isPannable ? 'cursor-grab active:cursor-grabbing' : ''}`}
      >
        <div
          ref={pageRef}
          className="absolute top-1/2 left-1/2 flex"
          dir={reading.direction === 'rtl' ? 'rtl' : 'ltr'}
          style={{
            width: content.width,
            height: content.height,
            transform: baseTransform,
          }}
        >
          {shown.map((page) => (
            <PageImage
              key={page.index}
              page={page}
              filter={filter}
              cropScale={buildCropScale(state.visual)}
              isEager
              className="h-full flex-1"
              onSize={controls.reportPageSize}
            />
          ))}
        </div>
      </div>
      {state.fit === 'original' && isPannable && state.zoom === 1 ? (
        <OriginalSizeHint />
      ) : null}
      {state.zoom > 1 && shown[0] ? (
        <ZoomMinimap
          url={shown[0].url}
          rect={getViewportRect(viewport, content, state.zoom, pan)}
          onReset={() => controls.setZoom(1)}
        />
      ) : null}
    </>
  )
}

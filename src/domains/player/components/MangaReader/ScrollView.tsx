/**
 * ScrollView — continuous vertical (webtoon) and horizontal reading.
 *
 * @module domains/player/components/MangaReader/ScrollView
 * @remarks
 * Pages stack with no gap (vertical, 56% wide on desktop) or sit in a row
 * (horizontal, ordered by the direction). An `IntersectionObserver` reports
 * the page nearest the viewport centre as the position; seeking from the
 * bar scrolls to the page. Zoom here is the browser's own.
 */
import { buildCropScale, buildVisualFilter } from '@player/utils/manga-visual'
import { useEffect, useRef } from 'react'
import { PageImage } from './PageImage'
import { getMangaControls, useMangaSession } from './use-manga-session'
import { useResumeGuard } from './use-resume-guard'

/** Continuous reading surface. */
export function ScrollView() {
  const state = useMangaSession((s) => s)
  const controls = getMangaControls()
  const rootRef = useRef<HTMLDivElement>(null)
  const fromScroll = useRef(-1)
  const { reading } = state
  const isVertical = reading.mode === 'vertical'
  const filter = buildVisualFilter(state.visual)
  const pages = state.pages
  const isResuming = useResumeGuard(rootRef, pages, state.position)

  useEffect(() => {
    const root = rootRef.current
    if (!root || pages.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (isResuming.current) return
        const best = entries
          .filter((entry) => entry.isIntersecting)
          .toSorted((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        const index = Number(
          (best?.target as HTMLElement | undefined)?.dataset.index
        )
        if (Number.isInteger(index)) {
          fromScroll.current = index
          controls.seek(index)
        }
      },
      { root, threshold: [0.5, 0.75] }
    )
    for (const child of root.querySelectorAll('[data-index]'))
      observer.observe(child)
    return () => observer.disconnect()
  }, [controls, pages, isResuming])

  useEffect(() => {
    if (fromScroll.current === state.position) return
    rootRef.current
      ?.querySelector(`[data-index="${state.position}"]`)
      ?.scrollIntoView({ block: 'start', inline: 'center' })
  }, [state.position])

  return (
    <div
      ref={rootRef}
      data-manga-scroll
      dir={reading.direction === 'rtl' ? 'rtl' : 'ltr'}
      className={
        isVertical
          ? 'size-full overflow-x-hidden overflow-y-auto'
          : 'flex size-full items-center gap-1.5 overflow-x-auto overflow-y-hidden px-2'
      }
    >
      <div
        className={
          isVertical ? 'mx-auto flex w-full flex-col lg:w-[56%]' : 'contents'
        }
      >
        {pages.map((page) => (
          <div
            key={`${page.index}:${page.url}`}
            data-index={page.index}
            className={isVertical ? '' : 'h-[94%] shrink-0'}
          >
            <PageImage
              page={page}
              filter={filter}
              cropScale={buildCropScale(state.visual)}
              isEager={page.index < 2}
              className={isVertical ? 'w-full' : 'h-full'}
              onSize={controls.reportPageSize}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

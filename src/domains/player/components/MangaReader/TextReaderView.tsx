/**
 * TextReaderView — scrollable prose reader for light novel / novel chapters.
 *
 * @module domains/player/components/MangaReader/TextReaderView
 * @remarks
 * Renders safe React `<p>` elements (never raw HTML) inside a centered
 * reading column with background-aware ink contrast. Tracks the top visible
 * paragraph with a throttled `IntersectionObserver` so reading progress
 * persists via `controls.seek(index)`.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useEffect, useRef } from 'react'
import { getMangaControls, useMangaSession } from './use-manga-session'

const SEEK_THROTTLE_MS = 250

const TEXT_COLORS = {
  black: 'text-neutral-100',
  white: 'text-neutral-900',
  sepia: 'text-neutral-900',
} as const

/** Scrollable text chapter view. */
export function TextReaderView() {
  const state = useMangaSession((s) => s)
  const controls = getMangaControls()
  const rootRef = useRef<HTMLDivElement>(null)
  const fromScroll = useRef(-1)
  const lastSeekAt = useRef(0)
  const pages = state.pages
  const textColor = TEXT_COLORS[state.visual.background]

  useEffect(() => {
    const root = rootRef.current
    if (!root || pages.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        const now = Date.now()
        if (now - lastSeekAt.current < SEEK_THROTTLE_MS) return
        const best = entries
          .filter((entry) => entry.isIntersecting)
          .toSorted((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        const index = Number(
          (best?.target as HTMLElement | undefined)?.dataset.index
        )
        if (Number.isInteger(index) && index !== fromScroll.current) {
          fromScroll.current = index
          lastSeekAt.current = now
          controls.seek(index)
        }
      },
      { root, rootMargin: '0px 0px -65% 0px', threshold: [0, 0.25, 0.5] }
    )
    for (const child of root.querySelectorAll('[data-index]'))
      observer.observe(child)
    return () => observer.disconnect()
  }, [controls, pages])

  useEffect(() => {
    if (fromScroll.current === state.position) return
    rootRef.current
      ?.querySelector(`[data-index="${state.position}"]`)
      ?.scrollIntoView({ block: 'start' })
  }, [state.position])

  return (
    <div
      ref={rootRef}
      data-manga-text-scroll
      className={`size-full overflow-x-hidden overflow-y-auto select-text ${textColor}`}
    >
      <article className="mx-auto max-w-3xl space-y-5 px-6 py-10 text-base leading-relaxed sm:text-lg">
        {state.chapterNumber !== null ? (
          <header className="border-b border-current/15 pb-4">
            <h2 className="text-xl font-semibold sm:text-2xl">
              {clientText('Chapter')} {state.chapterNumber}
            </h2>
          </header>
        ) : null}

        {pages.map((page) =>
          typeof page.text === 'string' ? (
            <p key={page.index} data-index={page.index} className="break-words">
              {page.text}
            </p>
          ) : null
        )}

        <footer className="flex items-center justify-between gap-4 border-t border-current/15 pt-8 pb-6">
          <button
            type="button"
            disabled={state.previous === null}
            onClick={controls.openPrevious}
            className="rounded-lg border border-current/20 px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {clientText('Previous')}
          </button>
          <button
            type="button"
            disabled={state.next === null}
            onClick={controls.openNext}
            className="rounded-lg border border-current/20 px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {clientText('Next')}
          </button>
        </footer>
      </article>
    </div>
  )
}

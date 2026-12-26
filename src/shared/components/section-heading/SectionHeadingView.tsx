/**
 * SectionHeadingView — {@link SectionHeading} for React islands, whose
 * headings change while the page lives. Same markup, same styles.
 *
 * @module shared/components/section-heading/SectionHeadingView
 */
import type { PixelEmblemName } from '@components/pixel-emblem/types'

export interface SectionHeadingViewProps {
  headingId: string
  title: string
  kanji: string
  emblem: PixelEmblemName
  /** Short tally beside the title. */
  count?: string
}

export function SectionHeadingView({
  headingId,
  title,
  kanji,
  emblem,
  count,
}: Readonly<SectionHeadingViewProps>) {
  const spine = { '--n': kanji.length } as React.CSSProperties
  return (
    <>
      <div className="section-heading section-lg flex flex-wrap items-end justify-between gap-x-3 gap-y-1 pt-4 pb-3">
        <div
          className="section-lead flex min-w-0 items-center gap-4"
          style={spine}
        >
          <h2
            id={headingId}
            className="section-title font-heading text-on-surface text-lg font-bold tracking-[0.12em] uppercase md:text-xl min-[1100px]:text-26"
          >
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 16 16"
              className="section-emblem size-4 shrink-0"
            >
              <use href={`#emb-${emblem}`} />
            </svg>
            <span className="section-text min-w-0">{title}</span>
            <span lang="ja" aria-hidden="true" className="section-ja">
              {kanji}
            </span>
          </h2>
          {count ? (
            <p className="section-note font-label text-on-surface-muted text-11 tracking-[0.12em] uppercase">
              {count}
            </p>
          ) : null}
        </div>
      </div>
      <i aria-hidden="true" className="section-spine" style={spine} />
    </>
  )
}

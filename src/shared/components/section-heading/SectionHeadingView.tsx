/**
 * SectionHeadingView — {@link SectionHeading} for React islands, whose
 * headings change while the page lives. Same markup, same styles.
 *
 * @module shared/components/section-heading/SectionHeadingView
 */
export interface SectionHeadingViewProps {
  headingId: string
  title: string
  kanji: string
  /** Short tally beside the title. */
  count?: string
}

export function SectionHeadingView({
  headingId,
  title,
  kanji,
  count,
}: Readonly<SectionHeadingViewProps>) {
  return (
    <div className="section-heading section-lg flex flex-wrap items-end justify-between gap-3 pt-4 pb-3">
      <div className="section-lead flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
        <h2
          id={headingId}
          className="section-title font-heading text-on-surface text-lg font-bold tracking-[0.12em] uppercase md:text-xl"
        >
          <span className="section-text min-w-0">{title}</span>
          {'\u00a0'}
          <span lang="ja" aria-hidden="true" className="section-ja">
            {kanji}
          </span>
        </h2>
        {count ? (
          <p className="section-note section-tally plate-label">{count}</p>
        ) : null}
      </div>
    </div>
  )
}

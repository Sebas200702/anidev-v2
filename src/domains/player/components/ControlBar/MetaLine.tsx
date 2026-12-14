/**
 * MetaLine — the line under every player's hero row.
 *
 * @module domains/player/components/ControlBar/MetaLine
 * @remarks Left: the item ("S01 · E07 — Title", "Artist — Song",
 * "Cap. 118 — Series"). Right: the summary of what is chosen in the settings
 * aside ("Audio JA / Sub ES / 1080p / 1×"); a passing notice (loading, skip
 * the opening, next up) takes its place while it lasts.
 */

export interface MetaLineProps {
  item: string
  /** What the settings aside has chosen, joined with " / ". */
  summary?: string
  /** Passing status that replaces the summary while set. */
  notice?: string
  /** Paint the notice in the accent (inside a skippable section). */
  isNoticeAccent?: boolean
}

export function MetaLine({
  item,
  summary,
  notice,
  isNoticeAccent = false,
}: Readonly<MetaLineProps>) {
  const right = notice ?? summary
  return (
    <p className="font-label flex justify-between gap-4 text-xs tracking-[0.2em] uppercase max-sm:text-[10px] max-sm:tracking-[0.14em]">
      <span className="truncate text-neutral-50">{item}</span>
      {right ? (
        <span
          aria-live="polite"
          data-detail
          className={`truncate ${notice && isNoticeAccent ? 'text-editorial-ink' : 'text-neutral-400'}`}
        >
          {right}
        </span>
      ) : null}
    </p>
  )
}

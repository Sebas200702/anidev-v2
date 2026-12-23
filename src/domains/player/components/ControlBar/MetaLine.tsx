/**
 * MetaLine — the line under every player's control row.
 *
 * @module domains/player/components/ControlBar/MetaLine
 * @remarks Left: the item ("S01 · E07 — Title", "Artist — Song",
 * "Cap. 118 — Series"). Right: what the figure draws for the kind — the
 * chosen settings ("Audio JA / Sub ES / 1080p / 1×"), or the context and
 * what comes next for a song. Passing notices go on the frame instead.
 */

export interface MetaLineProps {
  item: string
  /** Right side, parts joined with " / ". */
  summary?: string
}

export function MetaLine({ item, summary }: Readonly<MetaLineProps>) {
  return (
    <p
      data-bar-meta
      className="font-label flex justify-between gap-6 text-xs tracking-[0.2em] whitespace-nowrap uppercase max-sm:text-10 max-sm:tracking-[0.14em]"
    >
      <span className="truncate text-neutral-50">{item}</span>
      {summary ? (
        <span data-detail className="truncate text-neutral-400">
          {summary}
        </span>
      ) : null}
    </p>
  )
}

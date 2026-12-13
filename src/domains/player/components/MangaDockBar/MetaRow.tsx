/**
 * MetaRow — chapter metadata line of the docked manga bar.
 *
 * @module domains/player/components/MangaDockBar/MetaRow
 * @remarks
 * Metadata (or "End of ..." on the last page), the chapter list button and
 * the dashed "next chapter" ticket, which turns solid on the last page.
 */
import { IconListDetails } from '@tabler/icons-react'
import { QUIET } from './constants'

/** Props of {@link MetaRow}. */
export interface MetaRowProps {
  metaLine: string
  isLastPage: boolean
  isChaptersOpen: boolean
  hasChapters: boolean
  hasNextChapter: boolean
  onChapters: () => void
  onNextChapter: () => void
}

const NEXT_BASE =
  'font-label focus-visible:outline-focus rounded-editorial inline-flex h-9 cursor-pointer items-center border-2 px-3 text-[11px] tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 max-sm:px-2.5'
const NEXT_GHOST =
  'border-dashed border-neutral-300 text-neutral-50 hover:border-neutral-50'
const NEXT_HIGHLIGHT =
  'text-surface shadow-hard-sm border-neutral-50 bg-neutral-50'

/** Metadata line with the chapter actions. */
export function MetaRow(props: Readonly<MetaRowProps>) {
  const { isLastPage } = props
  return (
    <div className="font-label -mt-1 flex items-center justify-between gap-4 text-xs tracking-[0.2em] whitespace-nowrap uppercase max-sm:text-[10px] max-sm:tracking-[0.14em]">
      <span className="truncate text-neutral-50">
        {isLastPage
          ? `End of ${props.metaLine.split(' · ')[0]}`
          : props.metaLine}
      </span>
      <span className="text-brand-300 flex items-center gap-3.5">
        {isLastPage ? (
          <span className="text-neutral-400 max-sm:hidden">Progress saved</span>
        ) : null}
        <button
          type="button"
          aria-label="Chapters"
          aria-pressed={props.isChaptersOpen}
          disabled={!props.hasChapters}
          className={`${QUIET} -mr-1.5 disabled:cursor-not-allowed disabled:opacity-40`}
          onClick={props.onChapters}
        >
          <IconListDetails
            aria-hidden="true"
            className="size-5"
            strokeWidth={1.75}
          />
        </button>
        <button
          type="button"
          disabled={!props.hasNextChapter}
          onClick={props.onNextChapter}
          className={`${isLastPage ? NEXT_HIGHLIGHT : NEXT_GHOST} ${NEXT_BASE}`}
        >
          Next ch. →
        </button>
      </span>
    </div>
  )
}

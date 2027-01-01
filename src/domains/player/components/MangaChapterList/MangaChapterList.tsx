/**
 * MangaChapterList — right drawer with the chapters of the manga.
 *
 * @module domains/player/components/MangaChapterList/MangaChapterList
 * @remarks
 * Presentational (mockup `.chap` rows, shared drawer style): kicker number
 * in Kode Mono, title, state tag on the right; the chapter on screen has a
 * `brand-700` outline. A listbox with roving focus (arrows, Home, End,
 * Enter) that opens scrolled to the current chapter; Escape closes. Only the
 * number and title are shown, never where a chapter comes from.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useElementKeys } from '@player/components/QueueDrawer/use-element-keys'
import { IconX } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import type { MangaChapterInfo } from '@player/manga-sources'
import { STATE_LABELS } from './constants'
import { getChapterRows, moveChapterFocus } from './chapter-rows'

/** Props of {@link MangaChapterList}. */
export interface MangaChapterListProps {
  chapters: readonly MangaChapterInfo[]
  currentChapterId: string
  onPick: (chapter: MangaChapterInfo) => void
  onClose: () => void
}

const ROW =
  'font-label focus-visible:outline-focus rounded-editorial bg-surface-raised border-border hover:border-neutral-500 flex min-h-12 w-full cursor-pointer items-center gap-4 border px-4 text-left text-sm font-semibold text-neutral-50 focus-visible:outline-2 aria-selected:border-brand-700 aria-selected:border-2'

/** Chapter list drawer. */
export function MangaChapterList(props: Readonly<MangaChapterListProps>) {
  const rows = getChapterRows(props.chapters, props.currentChapterId)
  const currentIndex = Math.max(
    rows.findIndex((row) => row.state === 'current'),
    0
  )
  const [active, setActive] = useState(currentIndex)
  const listRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const node = listRef.current?.children[active]
    if (node instanceof HTMLElement) node.focus({ preventScroll: false })
  }, [active])

  useElementKeys(dialogRef, (event) => {
    if (event.key === 'Escape') return props.onClose()
    const next = moveChapterFocus(active, event.key, rows.length)
    if (next === active) return
    event.preventDefault()
    setActive(next)
  })

  return (
    <dialog
      open
      ref={dialogRef}
      aria-label={clientText('Chapters')}
      data-manga-chapters
      className="border-border-strong bg-surface-raised shadow-lift-lg absolute inset-y-0 right-0 left-auto z-20 m-0 flex h-auto max-h-none w-[360px] max-w-[75%] flex-col border-l-2 text-inherit"
    >
      <div className="border-border flex items-center justify-between border-b px-4 py-3.5">
        <h3 className="font-label text-sm font-bold tracking-[0.14em] text-neutral-50 uppercase">
          {clientText('Chapters')}{' '}
          <span className="text-11 ml-2 font-normal text-neutral-400">
            {rows.length}
          </span>
        </h3>
        <button
          type="button"
          aria-label={clientText('Close chapters')}
          onClick={props.onClose}
          className="focus-visible:outline-focus rounded-editorial hover:bg-veil/10 grid size-8 cursor-pointer place-items-center text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
        >
          <IconX aria-hidden="true" className="size-4" />
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="font-label p-4 text-xs tracking-[0.16em] text-neutral-300 uppercase">
          {clientText('No chapters available right now')}
        </p>
      ) : (
        <div
          role="listbox"
          ref={listRef}
          aria-label={clientText('Chapters')}
          className="flex flex-1 flex-col gap-2 overflow-y-auto p-3"
        >
          {rows.map((row, index) => (
            <button
              key={row.chapter.chapterId}
              type="button"
              role="option"
              aria-selected={row.state === 'current'}
              tabIndex={index === active ? 0 : -1}
              onClick={() => props.onPick(row.chapter)}
              className={ROW}
            >
              <span className="text-brand-300 min-w-20 text-xs tracking-[0.14em] uppercase">
                {row.label}
              </span>
              <span className="flex-1 truncate font-sans">
                {row.title ?? ''}
              </span>
              <em className="text-11 tracking-[0.14em] text-neutral-400 uppercase not-italic">
                {clientText(
                  row.isMissing ? 'No source' : STATE_LABELS[row.state]
                )}
              </em>
            </button>
          ))}
        </div>
      )}
    </dialog>
  )
}

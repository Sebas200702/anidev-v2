/**
 * Menus and cards drawn over the manga pages.
 *
 * @module domains/player/components/MangaReader/ReaderOverlays
 */
import { dispatch } from '@player/commands/dispatch'
import { playerStore } from '@player/stores/use-player-store/store'
import { queuedNext } from '@player/utils/queued-next'
import { useStore } from 'zustand'
import { clientText } from '@shared/i18n/translate/client'
import { MangaChapterList } from '@player/components/MangaChapterList'
import type { MangaSessionState } from '@player/services/manga-session'
import { useCurrentItem } from '@player/stores/use-player-store'
import { missingChapterNotice } from '@player/components/MangaChapterList/chapter-rows'
import { ChapterEndCard } from './ChapterEndCard'
import { TapZoneHelp } from './TapZoneHelp'
import type { getMangaControls } from './use-manga-session'

/** Props of {@link ReaderOverlays}. */
export interface ReaderOverlaysProps {
  state: MangaSessionState
  controls: ReturnType<typeof getMangaControls>
  currentChapterId: string
  hasPages: boolean
}

/** Settings sheet, chapter list, end-of-chapter card and zone help. */
export function ReaderOverlays({
  state,
  controls,
  currentChapterId,
  hasPages,
}: Readonly<ReaderOverlaysProps>) {
  const { next } = state
  const item = useCurrentItem()
  const manga = item?.kind === 'manga' ? item : undefined
  const closeMenu = () => controls.setMenu(null)
  // What is queued goes before the next chapter of the manga.
  const queued = useStore(playerStore, ({ queue }) => queuedNext(queue))
  const nextChapter = next
    ? clientText('Chapter {number}', { number: next.number })
    : undefined
  return (
    <>
      {state.menu === 'chapters' ? (
        <MangaChapterList
          chapters={state.chapters}
          currentChapterId={currentChapterId}
          onPick={controls.openChapter}
          onClose={closeMenu}
        />
      ) : null}
      {state.status === 'ended' && hasPages ? (
        <ChapterEndCard
          chapterNumber={state.chapterNumber}
          total={state.total}
          mangaTitle={manga?.title}
          coverUrl={manga?.artworkUrl}
          nextLabel={queued ?? nextChapter}
          nextNotice={next && !queued ? missingChapterNotice(next) : undefined}
          onNext={
            queued
              ? () => dispatch({ type: 'next', reason: 'user' })
              : controls.openNext
          }
          onRestart={() => controls.seek(0)}
          onChapters={() => controls.setMenu('chapters')}
        />
      ) : null}
      {state.menu === 'zones' ? (
        <TapZoneHelp direction={state.reading.direction} onClose={closeMenu} />
      ) : null}
    </>
  )
}

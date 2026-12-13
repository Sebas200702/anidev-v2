/**
 * Menus and cards drawn over the manga pages.
 *
 * @module domains/player/components/MangaReader/ReaderOverlays
 */
import { MangaChapterList } from '@player/components/MangaChapterList'
import type { MangaSessionState } from '@player/services/manga-session'
import { ChapterEndCard } from './ChapterEndCard'
import { SettingsSheet } from './SettingsSheet'
import { TapZoneHelp } from './TapZoneHelp'
import type { useEnhanceToggle } from './use-enhance-toggle'
import type { getMangaControls } from './use-manga-session'

/** Props of {@link ReaderOverlays}. */
export interface ReaderOverlaysProps {
  state: MangaSessionState
  controls: ReturnType<typeof getMangaControls>
  enhance: ReturnType<typeof useEnhanceToggle>
  currentChapterId: string
  hasPages: boolean
  isReducedMotion: boolean
}

/** Settings sheet, chapter list, end-of-chapter card and zone help. */
export function ReaderOverlays({
  state,
  controls,
  enhance,
  currentChapterId,
  hasPages,
  isReducedMotion,
}: Readonly<ReaderOverlaysProps>) {
  const { next } = state
  const closeMenu = () => controls.setMenu(null)
  return (
    <>
      {state.menu === 'settings' ? (
        <SettingsSheet
          visual={state.visual}
          animation={state.animation}
          isReducedMotion={isReducedMotion}
          onVisual={controls.setVisual}
          onAnimation={controls.setAnimation}
          {...enhance}
          onClose={closeMenu}
        />
      ) : null}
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
          nextLabel={next ? `Chapter ${next.number}` : undefined}
          onNext={controls.openNext}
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

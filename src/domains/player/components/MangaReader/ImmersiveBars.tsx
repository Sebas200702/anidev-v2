/**
 * ImmersiveBars — the fullscreen chrome of the reader, store-connected.
 *
 * @module domains/player/components/MangaReader/ImmersiveBars
 * @remarks
 * Top bar and bottom bar of mockup FIG. 09, fed by the same props as the
 * docked bar so both stay in step. Popovers open away from the screen edge.
 * Hidden chrome leaves only the progress hairline (FIG. 10).
 */
import {
  FitMenu,
  LanguageMenu,
  ReadingMenu,
} from '@player/components/MangaDockBar/MangaMenus'
import { FIT_TICKETS } from '@player/components/MangaDockBar/constants'
import { useMangaBarProps } from '@player/components/MangaDockBar/use-bar-props'
import { openQueue } from '@player/components/QueueDrawer'
import { useCurrentItem } from '@player/stores/use-player-store'
import { ImmersiveBottomBar } from './ImmersiveBottomBar'
import { ImmersiveTopBar } from './ImmersiveTopBar'
import { ThumbnailTray } from './ThumbnailTray'
import { toggleImmersive } from './immersive'
import { getMangaControls, useMangaSession } from './use-manga-session'

/** Strips the leading zero of the three-digit counter (`007` becomes `07`). */
const shortCounter = (counter: string) => counter.replace(/\b0(\d\d)\b/g, '$1')

/** Closes fullscreen first: the queue lives outside the media layer. */
const showQueue = () => {
  if (!document.fullscreenElement) return openQueue()
  void document.exitFullscreen().then(openQueue)
}

/** Top and bottom chrome while reading fullscreen. */
export function ImmersiveBars() {
  const bar = useMangaBarProps()
  const item = useCurrentItem()
  const state = useMangaSession((s) => s)
  const controls = getMangaControls()
  if (!bar || item?.kind !== 'manga') return null
  const close = () => bar.onMenu(null)
  const toggle = (menu: 'language' | 'reading' | 'fit') =>
    bar.onMenu(bar.openMenu === menu ? null : menu)
  return (
    <>
      <ImmersiveTopBar
        title={item.title}
        chapterLabel={`Ch. ${state.chapterNumber ?? ''}`}
        language={bar.language}
        isLanguageOpen={bar.openMenu === 'language'}
        isLanguageLocked={bar.languages.length < 2}
        isReadingOpen={bar.openMenu === 'reading'}
        isSettingsOpen={state.menu === 'settings'}
        languageMenu={
          bar.openMenu === 'language' ? (
            <LanguageMenu
              placement="bottom"
              languages={bar.languages}
              language={bar.language}
              notice={bar.languageNotice}
              onClose={close}
              onPick={bar.onLanguage}
            />
          ) : null
        }
        readingMenu={
          bar.openMenu === 'reading' ? (
            <ReadingMenu
              placement="bottom"
              mode={bar.mode}
              direction={bar.direction}
              onMode={bar.onMode}
              onDirection={bar.onDirection}
              onTapZones={bar.onTapZones}
              onClose={close}
            />
          ) : null
        }
        onExit={toggleImmersive}
        onLanguage={() => toggle('language')}
        onReading={() => toggle('reading')}
        onSettings={bar.onSettings}
        onQueue={showQueue}
      />
      <ImmersiveBottomBar
        position={bar.position}
        total={bar.total}
        counter={shortCounter(bar.counter)}
        direction={bar.direction}
        fitLabel={FIT_TICKETS[bar.fit]}
        isTrayOpen={bar.isTrayOpen}
        isFitOpen={bar.openMenu === 'fit'}
        tray={
          bar.isTrayOpen ? (
            <ThumbnailTray
              isInline
              pages={state.pages}
              position={state.position}
              direction={bar.direction}
              onSeek={controls.seek}
            />
          ) : null
        }
        fitMenu={
          bar.openMenu === 'fit' ? (
            <FitMenu
              placement="top"
              fit={bar.fit}
              onPick={bar.onFit}
              onClose={close}
            />
          ) : null
        }
        onSeek={bar.onSeek}
        onNext={controls.next}
        onPrevious={controls.previous}
        onTray={bar.onTray}
        onFit={() => toggle('fit')}
      />
    </>
  )
}

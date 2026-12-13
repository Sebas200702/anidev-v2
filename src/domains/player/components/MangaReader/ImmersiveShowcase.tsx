/**
 * ImmersiveShowcase — static fullscreen chrome with fixture data for
 * `/showcase` (an Astro page cannot pass JSX nodes as React props).
 *
 * @module domains/player/components/MangaReader/ImmersiveShowcase
 */
import type { ReadingDirection } from '@player/engines/manga'
import { mangaPagesFixture } from '../../fixtures'
import { ImmersiveBottomBar } from './ImmersiveBottomBar'
import { ImmersiveTopBar } from './ImmersiveTopBar'
import { ThumbnailTray } from './ThumbnailTray'

const noop = () => {}

/** Top and bottom chrome over an empty stage. */
export function ImmersiveShowcase(
  props: Readonly<{
    direction: ReadingDirection
    isTrayOpen: boolean
  }>
) {
  return (
    <>
      <ImmersiveTopBar
        title="Sousou no Frieren"
        chapterLabel="Ch. 118"
        language="es"
        isLanguageOpen={false}
        isReadingOpen={false}
        isSettingsOpen={false}
        languageMenu={null}
        readingMenu={null}
        onExit={noop}
        onLanguage={noop}
        onReading={noop}
        onSettings={noop}
        onQueue={noop}
      />
      <ImmersiveBottomBar
        position={6}
        total={48}
        counter="07 / 48"
        direction={props.direction}
        fitLabel="Height"
        isTrayOpen={props.isTrayOpen}
        isFitOpen={false}
        tray={
          props.isTrayOpen ? (
            <ThumbnailTray
              isInline
              pages={mangaPagesFixture}
              position={3}
              direction={props.direction}
              onSeek={noop}
            />
          ) : null
        }
        fitMenu={null}
        onSeek={noop}
        onNext={noop}
        onPrevious={noop}
        onTray={noop}
        onFit={noop}
      />
    </>
  )
}

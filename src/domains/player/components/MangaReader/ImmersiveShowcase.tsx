/**
 * ImmersiveShowcase — static fullscreen chrome with fixture data for
 * `/showcase` (an Astro page cannot pass JSX nodes as React props).
 *
 * @module domains/player/components/MangaReader/ImmersiveShowcase
 */
import type { ReadingDirection } from '@player/engines/manga'
import { mangaPagesFixture } from '@player/fixtures'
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
        isSettingsOpen={false}
        onExit={noop}
        onSettings={noop}
        onQueue={noop}
      />
      <ImmersiveBottomBar
        position={6}
        total={48}
        counter="07 / 48"
        direction={props.direction}
        isTrayOpen={props.isTrayOpen}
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
        onSeek={noop}
        onNext={noop}
        onPrevious={noop}
        onTray={noop}
      />
    </>
  )
}

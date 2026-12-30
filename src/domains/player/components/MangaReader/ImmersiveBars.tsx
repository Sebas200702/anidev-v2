/**
 * ImmersiveBars — the fullscreen chrome of the reader, store-connected.
 *
 * @module domains/player/components/MangaReader/ImmersiveBars
 * @remarks
 * Top bar and bottom bar of mockup FIG. 09, fed by the same props as the
 * docked bar so both stay in step. Popovers open away from the screen edge.
 * Hidden chrome leaves only the progress hairline (FIG. 10).
 */
import { clientText } from '@shared/i18n/translate/client'
import { useMangaBarProps } from '@player/components/MangaDockBar/use-bar-props'
import { FullscreenQueuePanel } from '@player/components/EpisodeFullscreenBar/FullscreenQueuePanel'
import { QueueColumn } from '@player/components/QueueColumn'
import { useState } from 'react'
import {
  toggleSettings,
  useSettingsAside,
} from '@player/services/settings-aside'
import { useCurrentItem } from '@player/stores/use-player-store'
import { ImmersiveBottomBar } from './ImmersiveBottomBar'
import { ImmersiveTopBar } from './ImmersiveTopBar'
import { ThumbnailTray } from './ThumbnailTray'
import { toggleImmersive } from './immersive'
import { getMangaControls, useMangaSession } from './use-manga-session'

/** Strips the leading zero of the three-digit counter (`007` becomes `07`). */
const shortCounter = (counter: string) => counter.replace(/\b0(\d\d)\b/g, '$1')

/** Top and bottom chrome while reading fullscreen. */
export function ImmersiveBars() {
  const bar = useMangaBarProps()
  const item = useCurrentItem()
  const state = useMangaSession((s) => s)
  const isSettingsOpen = useSettingsAside((s) => s.isOpen)
  const controls = getMangaControls()
  const [isQueueOpen, setIsQueueOpen] = useState(false)
  if (!bar || item?.kind !== 'manga') return null
  return (
    <>
      <ImmersiveTopBar
        title={item.title}
        chapterLabel={clientText('Ch. {number}', {
          number: state.chapterNumber ?? '',
        })}
        isSettingsOpen={isSettingsOpen}
        onExit={toggleImmersive}
        onSettings={toggleSettings}
        onQueue={() => setIsQueueOpen((isOpen) => !isOpen)}
      />
      {isQueueOpen ? (
        <FullscreenQueuePanel onClose={() => setIsQueueOpen(false)}>
          <QueueColumn />
        </FullscreenQueuePanel>
      ) : null}
      <ImmersiveBottomBar
        position={bar.position}
        total={bar.total}
        counter={shortCounter(bar.counter)}
        direction={bar.direction}
        isTrayOpen={bar.isTrayOpen}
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
        onSeek={bar.onSeek}
        onNext={controls.next}
        onPrevious={controls.previous}
        onTray={bar.onTray}
      />
    </>
  )
}

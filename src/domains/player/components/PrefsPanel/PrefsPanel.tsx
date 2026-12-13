/**
 * PrefsPanel — the preferences dialog, connected to the player stores.
 *
 * @module domains/player/components/PrefsPanel/PrefsPanel
 * @remarks
 * Opened from the player's settings icon and from the site toolbar (through
 * `OPEN_PREFS_EVENT`). Changes are written to the stores at once; the stores
 * persist themselves. Escape and the scrim close it.
 */
import {
  getMangaControls,
  useMangaSession,
} from '@player/components/MangaReader/use-manga-session'
import {
  openEnhancePanel,
  loadCapabilities,
  useEnhanceCaps,
} from '@player/services/enhance'
import {
  closePrefsPanel,
  selectPrefsSection,
  usePrefsPanel,
} from '@player/services/prefs-panel'
import { usePlayerStore } from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlayerPrefs } from '@player/types'
import { bannerStateOf } from '@player/utils/enhance-menu'
import { resetSection } from '@player/utils/prefs-sections'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { PrefsPanelView } from './PrefsPanelView'
import { SectionBody } from './SectionBody'
import { useEscapeClose } from './use-escape-close'
import { useHasKeyboard } from './use-has-keyboard'

const update = (change: (prefs: PlayerPrefs) => PlayerPrefs) =>
  playerStore.setState((state) => ({ prefs: change(state.prefs) }))

/** The dialog; renders nothing while closed. */
export function PrefsPanel() {
  const { isOpen, section } = usePrefsPanel()
  const prefs = usePlayerStore((state) => state.prefs)
  const caps = useEnhanceCaps()
  const reader = useMangaSession((state) => state)
  const hasKeyboard = useHasKeyboard()
  const dialogRef = useRef<HTMLDivElement>(null)
  useEscapeClose(isOpen, closePrefsPanel)

  useEffect(() => {
    if (!isOpen) return
    void loadCapabilities()
    dialogRef.current?.querySelector<HTMLElement>('button')?.focus()
  }, [isOpen])

  if (!isOpen || typeof document === 'undefined') return null
  const controls = getMangaControls()
  return createPortal(
    <div
      className="bg-surface/70 pointer-events-auto fixed inset-0 z-120 grid place-items-center p-4 backdrop-blur-sm max-md:p-0"
      onPointerDown={(event) =>
        event.target === event.currentTarget && closePrefsPanel()
      }
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Preferences"
        className="bg-surface-raised shadow-lift-lg rounded-editorial h-[min(40rem,100%)] w-full max-w-[760px] overflow-hidden border-2 border-border-strong max-md:h-full max-md:rounded-none max-md:border-0"
      >
        <PrefsPanelView
          section={section}
          onSection={selectPrefsSection}
          hasKeyboard={hasKeyboard}
          onReset={() => update((current) => resetSection(current, section))}
          onClose={closePrefsPanel}
        >
          <SectionBody
            section={section}
            prefsProps={{ prefs, onChange: update }}
            image={{
              banner: bannerStateOf(caps),
              isEnabled: prefs.enhance.enabled,
              onOpen: () => {
                closePrefsPanel()
                openEnhancePanel()
              },
            }}
            reader={{
              fit: reader.fit,
              animation: reader.animation,
              visual: reader.visual,
              onFit: controls.setFit,
              onAnimation: controls.setAnimation,
              onVisual: controls.setVisual,
            }}
          />
        </PrefsPanelView>
      </div>
    </div>,
    document.fullscreenElement ?? document.body
  )
}

/**
 * EnhanceSettingsPanel — the image settings dialog, connected to the prefs.
 *
 * @module domains/player/components/EnhanceSettings/EnhanceSettingsPanel
 * @remarks
 * Opened from the MEJORA menu's "Ajustes de imagen" link. Rendered into the
 * fullscreen element while the media layer is fullscreen, so it is visible
 * there too. Escape and the scrim close it.
 */
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import {
  closeEnhancePanel,
  loadCapabilities,
  updateEnhanceSettings,
  useEnhanceCaps,
  useEnhancePanelOpen,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import { applyPanelChange, bannerStateOf } from '@player/utils/enhance-menu'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { EnhanceSettingsView } from './EnhanceSettingsView'

/** The dialog; renders nothing while closed. */
export function EnhanceSettingsPanel() {
  const isOpen = useEnhancePanelOpen()
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const caps = useEnhanceCaps()
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    void loadCapabilities()
    dialogRef.current?.querySelector<HTMLElement>('button')?.focus()
  }, [isOpen])

  if (!isOpen || typeof document === 'undefined') return null
  return createPortal(
    <div
      className="bg-surface/70 pointer-events-auto fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-sm"
      onPointerDown={(event) =>
        event.target === event.currentTarget && closeEnhancePanel()
      }
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Ajustes de imagen"
        onKeyDown={(event) => event.key === 'Escape' && closeEnhancePanel()}
        className="bg-surface-overlay shadow-lift rounded-editorial flex max-h-full w-full max-w-2xl flex-col border-2 border-neutral-500 p-5"
      >
        <EnhanceSettingsView
          settings={settings}
          caps={caps}
          banner={bannerStateOf(caps)}
          onTune={(change) =>
            updateEnhanceSettings((current) =>
              applyPanelChange(current, change)
            )
          }
          onPreset={(preset) =>
            updateEnhanceSettings((current) =>
              applyPanelChange(current, { preset })
            )
          }
          onToggle={(change) =>
            updateEnhanceSettings((current) => ({ ...current, ...change }))
          }
          onRecheck={() => void loadCapabilities(true)}
          onReset={() => updateEnhanceSettings(() => DEFAULT_FILTER_SETTINGS)}
          onClose={closeEnhancePanel}
        />
      </div>
    </div>,
    document.fullscreenElement ?? document.body
  )
}

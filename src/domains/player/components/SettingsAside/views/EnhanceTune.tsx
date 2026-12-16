/**
 * EnhanceTune — the fine-tuning level wired to the enhance service.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceTune
 * @remarks Checks the device's capabilities when it opens.
 */
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import {
  loadCapabilities,
  updateEnhanceSettings,
  useEnhanceCaps,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import { applyPanelChange, bannerStateOf } from '@player/utils/enhance-menu'
import { useEffect } from 'react'
import { EnhanceTuneView } from './EnhanceTuneView'

export function EnhanceTune() {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const caps = useEnhanceCaps()
  useEffect(() => {
    void loadCapabilities()
  }, [])
  return (
    <EnhanceTuneView
      settings={settings}
      caps={caps}
      banner={bannerStateOf(caps)}
      onTune={(change) =>
        updateEnhanceSettings((current) => applyPanelChange(current, change))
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
    />
  )
}

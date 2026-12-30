/**
 * EnhanceTune — the fine-tuning level wired to the enhance service.
 *
 * @module domains/player/components/SettingsAside/views/EnhanceTune
 * @remarks Checks the device's capabilities when it opens.
 */
import {
  allowEnhanceOnBattery,
  loadCapabilities,
  resetImageSettings,
  updateEnhanceSettings,
  useEnhanceCaps,
  useEnhanceRuntime,
} from '@player/services/enhance'
import { usePlayerStore } from '@player/stores/use-player-store'
import { applyPanelChange, bannerStateOf } from '@player/utils/enhance-menu'
import { useEffect } from 'react'
import { EnhanceTuneView } from './EnhanceTuneView'

export function EnhanceTune() {
  const settings = usePlayerStore((state) => state.prefs.enhance)
  const caps = useEnhanceCaps()
  const isBatteryPaused = useEnhanceRuntime((state) => state.isBatteryPaused)
  useEffect(() => {
    void loadCapabilities()
  }, [])
  return (
    <EnhanceTuneView
      settings={settings}
      caps={caps}
      banner={bannerStateOf(caps, isBatteryPaused)}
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
      onUseOnBattery={allowEnhanceOnBattery}
      onRecheck={() => void loadCapabilities(true)}
      onReset={resetImageSettings}
    />
  )
}

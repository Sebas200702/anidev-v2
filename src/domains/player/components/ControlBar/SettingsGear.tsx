/**
 * SettingsGear — the gear wired to the settings aside store.
 *
 * @module domains/player/components/ControlBar/SettingsGear
 * @remarks For bars that do not own the open state (the fullscreen bars).
 */
import {
  toggleSettings,
  useSettingsAside,
} from '@player/services/settings-aside'
import { GearButton } from './GearButton'

export function SettingsGear({ className }: Readonly<{ className?: string }>) {
  const isOpen = useSettingsAside((state) => state.isOpen)
  return (
    <GearButton
      isOpen={isOpen}
      onClick={toggleSettings}
      className={className}
    />
  )
}

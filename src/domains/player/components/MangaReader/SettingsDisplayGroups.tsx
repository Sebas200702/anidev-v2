/**
 * SettingsDisplayGroups — margins and screen groups of the settings sheet.
 *
 * @module domains/player/components/MangaReader/SettingsDisplayGroups
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  BRIGHTNESS_RANGE,
  NIGHT_RANGE,
  type VisualSettings,
} from '@player/utils/manga-visual'
import { IconMoon, IconSun } from '@tabler/icons-react'
import { CropStrengthPicker } from './CropStrengthPicker'
import { SettingsSlider } from './SettingsSlider'
import { FIELD, GROUP, LABEL, SWITCH } from './settings-styles'

/** Props of {@link SettingsDisplayGroups}. */
export interface SettingsDisplayGroupsProps {
  visual: VisualSettings
  onVisual: (change: Partial<VisualSettings>) => void
}

/** Crop margins, brightness and night filter. */
export function SettingsDisplayGroups(
  props: Readonly<SettingsDisplayGroupsProps>
) {
  const { visual } = props
  return (
    <>
      <div className={GROUP}>
        <span className={LABEL}>{clientText('Margins')}</span>
        <label className={FIELD}>
          <span>
            {clientText('Crop margins')}{' '}
            <small className="block text-xs font-normal text-neutral-400">
              {clientText('Removes the white border from each page')}
            </small>
          </span>
          <input
            type="checkbox"
            checked={visual.cropMargins}
            onChange={(event) =>
              props.onVisual({ cropMargins: event.target.checked })
            }
            className={SWITCH}
          />
        </label>
        {visual.cropMargins ? (
          <CropStrengthPicker
            value={visual.cropStrength}
            onChange={(cropStrength) => props.onVisual({ cropStrength })}
          />
        ) : null}
      </div>
      <div className={GROUP}>
        <span className={LABEL}>{clientText('Display')}</span>
        <div className="flex flex-col gap-1.5">
          <span className={FIELD}>
            <span className="flex items-center gap-2">
              <IconSun aria-hidden="true" className="size-4" />
              {clientText('Brightness')}
            </span>
            <span className="font-label text-11 font-normal">
              {visual.brightness}%
            </span>
          </span>
          <SettingsSlider
            label={clientText('Brightness')}
            min={BRIGHTNESS_RANGE.min}
            max={BRIGHTNESS_RANGE.max}
            value={visual.brightness}
            onChange={(brightness) => props.onVisual({ brightness })}
          />
        </div>
        <label className={FIELD}>
          <span className="flex items-center gap-2">
            <IconMoon aria-hidden="true" className="size-4" />
            <span>
              {clientText('Night filter')}{' '}
              <small className="block text-xs font-normal text-neutral-400">
                {clientText('Warm tint, less blue light')}
              </small>
            </span>
          </span>
          <input
            type="checkbox"
            checked={visual.nightFilter}
            onChange={(event) =>
              props.onVisual({ nightFilter: event.target.checked })
            }
            className={SWITCH}
          />
        </label>
        {visual.nightFilter ? (
          <SettingsSlider
            label={clientText('Night intensity')}
            min={NIGHT_RANGE.min}
            max={NIGHT_RANGE.max}
            value={visual.nightIntensity}
            onChange={(nightIntensity) => props.onVisual({ nightIntensity })}
          />
        ) : null}
      </div>
    </>
  )
}

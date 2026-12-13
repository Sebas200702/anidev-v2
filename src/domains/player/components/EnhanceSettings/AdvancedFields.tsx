/**
 * AdvancedFields — cleanup, output and extras of the image settings.
 *
 * @module domains/player/components/EnhanceSettings/AdvancedFields
 */
import type { FilterCapabilities, FilterSettings } from '@player/filters/types'
import type { EnhanceTuning } from '@player/utils/enhance-menu'
import { LEVEL_OPTIONS, OUTPUT_OPTIONS } from './constants'
import { Field, Segmented, Switch } from './controls'

/** Props of {@link AdvancedFields}. */
export interface AdvancedFieldsProps {
  settings: FilterSettings
  caps: FilterCapabilities | null
  /** The device cannot run the filters (or they are paused). */
  isBlocked: boolean
  onTune: (change: EnhanceTuning) => void
  onToggle: (change: Partial<FilterSettings>) => void
}

const GROUP =
  'font-label pt-4 text-[10px] tracking-[0.2em] text-neutral-400 uppercase'

type LevelKey = 'deblock' | 'denoise' | 'deband' | 'sharpen'

/** Fields below the upscaler cards. */
export function AdvancedFields(props: Readonly<AdvancedFieldsProps>) {
  const { settings, caps, isBlocked } = props
  const level = (key: LevelKey, label: string) => (
    <Segmented
      label={label}
      value={settings[key]}
      options={LEVEL_OPTIONS}
      isDisabled={isBlocked}
      onChange={(value) => props.onTune({ [key]: value })}
    />
  )
  return (
    <>
      <p className={GROUP}>Pre-cleaning</p>
      <Field
        label="Deblocking"
        hint="Removes compression blocks before upscaling."
      >
        {level('deblock', 'Deblocking')}
      </Field>
      <Field label="Denoising" hint="Removes mosquito noise around lines.">
        {level('denoise', 'Denoising')}
      </Field>
      <Field
        label="Temporal noise reduction"
        hint="May cause ghosting on fast motion."
        isWarning
      >
        <Switch
          label="Temporal noise reduction"
          isOn={settings.temporalDenoise}
          isDisabled={isBlocked || !caps?.temporalDenoise.available}
          onChange={(temporalDenoise) => props.onTune({ temporalDenoise })}
        />
      </Field>
      <Field label="Debanding" hint="Smooths banding in gradients.">
        {level('deband', 'Debanding')}
      </Field>
      <Field label="Sharpness">{level('sharpen', 'Sharpness')}</Field>
      <p className={GROUP}>Output</p>
      <Field label="Output resolution">
        <Segmented
          label="Output resolution"
          value={settings.output}
          options={OUTPUT_OPTIONS}
          isDisabled={isBlocked}
          onChange={(output) => props.onTune({ output })}
        />
      </Field>
      <Field
        label="Show performance"
        hint="Shows smoothness and dropped frames over the video."
      >
        <Switch
          label="Show performance"
          isOn={settings.showFrameTime}
          isDisabled={isBlocked}
          onChange={(showFrameTime) => props.onToggle({ showFrameTime })}
        />
      </Field>
      <Field
        label="Turn off if it drops frames"
        hint="Only if you allow it. You will see a notice before it turns off."
      >
        <Switch
          label="Turn off if it drops frames"
          isOn={settings.autoDisable}
          isDisabled={isBlocked}
          onChange={(autoDisable) => props.onToggle({ autoDisable })}
        />
      </Field>
    </>
  )
}

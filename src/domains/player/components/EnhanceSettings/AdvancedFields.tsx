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
export function AdvancedFields(props: AdvancedFieldsProps) {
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
      <p className={GROUP}>Limpieza previa</p>
      <Field
        label="Limpieza de bloques"
        hint="Quita bloques de la compresión antes de escalar."
      >
        {level('deblock', 'Limpieza de bloques')}
      </Field>
      <Field
        label="Limpieza de ruido"
        hint="Quita el ruido «mosquito» alrededor de las líneas."
      >
        {level('denoise', 'Limpieza de ruido')}
      </Field>
      <Field
        label="Reducción de ruido entre cuadros"
        hint="Puede causar efecto fantasma en movimientos rápidos."
        isWarning
      >
        <Switch
          label="Reducción de ruido entre cuadros"
          isOn={settings.temporalDenoise}
          isDisabled={isBlocked || !caps?.temporalDenoise.available}
          onChange={(temporalDenoise) => props.onTune({ temporalDenoise })}
        />
      </Field>
      <Field label="Suavizado de bandas" hint="Suaviza bandas en degradados.">
        {level('deband', 'Suavizado de bandas')}
      </Field>
      <Field label="Nitidez">{level('sharpen', 'Nitidez')}</Field>
      <p className={GROUP}>Salida</p>
      <Field label="Resolución de salida">
        <Segmented
          label="Resolución de salida"
          value={settings.output}
          options={OUTPUT_OPTIONS}
          isDisabled={isBlocked}
          onChange={(output) => props.onTune({ output })}
        />
      </Field>
      <Field
        label="Mostrar rendimiento"
        hint="Muestra la fluidez y los fotogramas perdidos sobre el video."
      >
        <Switch
          label="Mostrar rendimiento"
          isOn={settings.showFrameTime}
          isDisabled={isBlocked}
          onChange={(showFrameTime) => props.onToggle({ showFrameTime })}
        />
      </Field>
      <Field
        label="Desactivar si pierde fotogramas"
        hint="Solo si tú lo permites. Verás un aviso antes de que se apague."
      >
        <Switch
          label="Desactivar si pierde fotogramas"
          isOn={settings.autoDisable}
          isDisabled={isBlocked}
          onChange={(autoDisable) => props.onToggle({ autoDisable })}
        />
      </Field>
    </>
  )
}

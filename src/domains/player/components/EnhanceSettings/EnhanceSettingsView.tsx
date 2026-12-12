/**
 * EnhanceSettingsView — Preferencias · Imagen (shell FIG. 16, 17, 20).
 *
 * @module domains/player/components/EnhanceSettings/EnhanceSettingsView
 * @remarks
 * Presentational. Changes apply at once (no save button). On a device that
 * cannot run the filters every control is disabled and the banner says why;
 * the copy never names the graphics technology.
 */
import type { FilterCapabilities, FilterSettings } from '@player/filters/types'
import {
  type BannerState,
  type EnhanceTuning,
  PRESET_LABELS,
} from '@player/utils/enhance-menu'
import { IconCpu, IconX } from '@tabler/icons-react'
import { AdvancedFields } from './AdvancedFields'
import { BANNER_COPY } from './constants'
import { BUTTON, Field, Segmented, Switch } from './controls'
import { UpscalerGrid } from './UpscalerGrid'

/** Props of {@link EnhanceSettingsView}. */
export interface EnhanceSettingsViewProps {
  settings: FilterSettings
  caps: FilterCapabilities | null
  banner: BannerState
  onTune: (change: EnhanceTuning) => void
  onPreset: (preset: 'saver' | 'balanced' | 'max') => void
  onToggle: (change: Partial<FilterSettings>) => void
  onRecheck: () => void
  onReset: () => void
  onClose: () => void
}

const PRESETS = ['saver', 'balanced', 'max', 'custom'] as const
const PRESET_OPTIONS = PRESETS.map(
  (id) => [id, PRESET_LABELS[id]] as [(typeof PRESETS)[number], string]
)

/** Panel body: banner, preset, scaling and the advanced fields. */
export function EnhanceSettingsView(props: EnhanceSettingsViewProps) {
  const { settings, caps, banner } = props
  const copy = BANNER_COPY[banner]
  const isBlocked = banner !== 'ready'
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-on-surface text-lg font-bold uppercase">
          Imagen
        </h2>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={props.onClose}
          className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
        >
          <IconX aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <div
          data-banner={banner}
          className="rounded-editorial mt-2 flex gap-3 border-2 border-neutral-500 p-3"
        >
          <IconCpu
            aria-hidden="true"
            className="size-5 shrink-0 text-neutral-300"
          />
          <div className="text-sm text-neutral-200">
            <p className="font-bold text-neutral-50">{copy.title}</p>
            <p>{copy.body}</p>
            {banner === 'unsupported' ? (
              <button
                type="button"
                onClick={props.onRecheck}
                className={`${BUTTON} mt-2 border-neutral-500 text-neutral-100 hover:border-neutral-50`}
              >
                Volver a comprobar
              </button>
            ) : null}
          </div>
        </div>
        <Field label="Mejora de imagen">
          <Switch
            label="Mejora de imagen"
            isOn={settings.enabled}
            isDisabled={isBlocked}
            onChange={(enabled) => props.onToggle({ enabled })}
          />
        </Field>
        <Field label="Preajuste">
          <Segmented
            label="Preajuste"
            value={settings.preset}
            options={PRESET_OPTIONS}
            isDisabled={isBlocked}
            onChange={(id) =>
              id === 'custom'
                ? props.onToggle({ preset: 'custom' })
                : props.onPreset(id)
            }
          />
        </Field>
        <p className="font-label pt-4 text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          Escalado
        </p>
        <UpscalerGrid
          value={settings.upscaler}
          caps={caps}
          onChange={(upscaler) => props.onTune({ upscaler })}
        />
        <AdvancedFields
          settings={settings}
          caps={caps}
          isBlocked={isBlocked}
          onTune={props.onTune}
          onToggle={props.onToggle}
        />
      </div>
      <div className="flex justify-between gap-3 pt-4">
        <button
          type="button"
          onClick={props.onReset}
          className={`${BUTTON} border-transparent text-neutral-300 hover:text-neutral-50`}
        >
          Restablecer sección
        </button>
        <button
          type="button"
          onClick={props.onClose}
          className={`${BUTTON} text-surface border-neutral-50 bg-neutral-50`}
        >
          Listo
        </button>
      </div>
    </div>
  )
}

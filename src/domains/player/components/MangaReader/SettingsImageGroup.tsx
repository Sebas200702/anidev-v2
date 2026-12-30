/**
 * SettingsImageGroup — image enhancement switch of the settings sheet.
 *
 * @module domains/player/components/MangaReader/SettingsImageGroup
 * @remarks
 * Mockup FIG. 21: a switch plus a link to the image preferences, where the
 * presets live. Hidden when no handler is given.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconExternalLink, IconSparkles } from '@tabler/icons-react'
import { FIELD, GROUP, LABEL, SWITCH } from './settings-styles'

/** Props of {@link SettingsImageGroup}. */
export interface SettingsImageGroupProps {
  isOn?: boolean
  onToggle?: (isOn: boolean) => void
  onOpenPrefs?: () => void
}

/** Image group. */
export function SettingsImageGroup(props: Readonly<SettingsImageGroupProps>) {
  if (!props.onToggle) return null
  return (
    <div className={GROUP}>
      <span className={LABEL}>{clientText('Image')}</span>
      <label className={FIELD}>
        <span className="flex items-center gap-2">
          <IconSparkles aria-hidden="true" className="size-4" />
          <span>
            {clientText('Enhance image')}{' '}
            <small className="block text-xs font-normal text-neutral-400">
              {clientText('Sharper pages, on your device')}
            </small>
          </span>
        </span>
        <input
          type="checkbox"
          checked={props.isOn ?? false}
          onChange={(event) => props.onToggle?.(event.target.checked)}
          className={SWITCH}
        />
      </label>
      <button
        type="button"
        onClick={props.onOpenPrefs}
        className="font-label text-brand-300 border-brand-600 focus-visible:outline-focus inline-flex cursor-pointer items-center gap-1.5 self-start border-b-2 pb-0.5 text-11 tracking-[0.14em] uppercase focus-visible:outline-2"
      >
        {clientText('Choose a preset in Preferences')}
        <IconExternalLink aria-hidden="true" className="size-3.5" />
      </button>
    </div>
  )
}

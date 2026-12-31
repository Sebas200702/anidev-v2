/**
 * LevelPicker — allow, ask first or block, for one permission.
 *
 * @module domains/party/components/LevelPicker/LevelPicker
 * @remarks
 * Three radios drawn as icons, each with its name for screen readers and as a
 * tooltip. Works inside a page's form (`defaultValue`) and inside an island.
 */
import { PERMISSION_LEVELS } from '@party/constants'
import type { PartyPermissionLevel } from '@party/types'
import { LEVEL_COPY } from '@party/utils/permission-copy'
import { LEVEL_ICONS } from './icons'
import { clientText } from '@shared/i18n/translate/client'

export interface LevelPickerProps {
  /** Name of the radios; unique on the page. */
  name: string
  /** What is being decided, for example "Add content, DJ". */
  label: string
  value?: PartyPermissionLevel
  defaultValue?: PartyPermissionLevel
  onChange?: (level: PartyPermissionLevel) => void
}

const CHECKED: Record<PartyPermissionLevel, string> = {
  allow: 'has-checked:bg-brand-700 has-checked:text-on-brand',
  ask: 'has-checked:bg-brand-300/20 has-checked:text-brand-200',
  block: 'has-checked:bg-surface-overlay has-checked:text-on-surface',
}

export function LevelPicker({
  name,
  label,
  value,
  defaultValue,
  onChange,
}: Readonly<LevelPickerProps>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="border-border-strong divide-border-strong rounded-editorial inline-flex shrink-0 divide-x border"
    >
      {PERMISSION_LEVELS.map((level) => {
        const LevelIcon = LEVEL_ICONS[level]
        return (
          <label
            key={level}
            title={clientText(LEVEL_COPY[level])}
            className={`has-focus-visible:outline-focus text-on-surface-subtle hover:text-on-surface grid h-8.5 w-9 cursor-pointer place-items-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-1 pointer-coarse:h-11 pointer-coarse:w-11 ${CHECKED[level]}`}
          >
            <input
              type="radio"
              name={name}
              value={level}
              aria-label={clientText(LEVEL_COPY[level])}
              className="sr-only"
              {...(onChange
                ? {
                    checked: value === level,
                    onChange: () => onChange(level),
                  }
                : { defaultChecked: defaultValue === level })}
            />
            <LevelIcon aria-hidden="true" className="size-4" />
          </label>
        )
      })}
    </div>
  )
}

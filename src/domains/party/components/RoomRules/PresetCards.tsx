/**
 * PresetCards — the quick setups of what listeners may do, as cards.
 *
 * @module domains/party/components/RoomRules/PresetCards
 */
import {
  LISTENER_PRESETS,
  type ListenerPresetId,
} from '@party/policies/presets'
import {
  IconEye,
  IconHandStop,
  IconPlaylistAdd,
  IconUsers,
} from '@tabler/icons-react'
import { clientText } from '@shared/i18n/translate/client'

const ICONS = {
  watch: IconEye,
  ask: IconHandStop,
  bring: IconPlaylistAdd,
  open: IconUsers,
} satisfies Record<ListenerPresetId, unknown>

export interface PresetCardsProps {
  current?: ListenerPresetId
  onChange: (id: ListenerPresetId) => void
}

export function PresetCards({ current, onChange }: Readonly<PresetCardsProps>) {
  return (
    <fieldset>
      <legend className="plate-label mb-2.5">
        {clientText('Quick setup for listeners')}
      </legend>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {LISTENER_PRESETS.map(({ id, title, hint }) => {
          const PresetIcon = ICONS[id]
          return (
            <label
              key={id}
              className="group/preset bg-surface hover:bg-surface-overlay rounded-editorial has-checked:shadow-[inset_2px_0_0_var(--color-brand-400)] has-focus-visible:outline-focus flex min-h-20 cursor-pointer flex-col gap-1.5 p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name="room-preset"
                value={id}
                checked={current === id}
                onChange={() => onChange(id)}
                className="sr-only"
              />
              <span className="font-heading group-has-checked/preset:text-editorial-ink flex items-center gap-2.5 text-sm font-bold">
                <PresetIcon aria-hidden="true" className="size-5 shrink-0" />
                {clientText(title)}
              </span>
              <span className="text-on-surface-muted text-xs leading-snug">
                {clientText(hint)}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

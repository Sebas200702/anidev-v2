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
      <legend className="plate-label mb-2.5">Quick setup for listeners</legend>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {LISTENER_PRESETS.map(({ id, title, hint }) => {
          const PresetIcon = ICONS[id]
          return (
            <label
              key={id}
              className="group/preset border-border-strong rounded-editorial has-checked:border-focus has-checked:bg-brand-700/20 has-focus-visible:outline-focus flex cursor-pointer flex-col gap-1 border-2 p-3.5 transition-colors hover:border-neutral-500 has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name="room-preset"
                value={id}
                checked={current === id}
                onChange={() => onChange(id)}
                className="sr-only"
              />
              <span className="font-heading flex items-center gap-3 text-sm font-bold">
                <PresetIcon
                  aria-hidden="true"
                  className="group-has-checked/preset:text-editorial-ink size-5 shrink-0"
                />
                {title}
              </span>
              <span className="text-on-surface-muted text-13 leading-snug">
                {hint}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

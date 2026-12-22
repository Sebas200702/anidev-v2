/**
 * RoomRules — content of the host's permissions dialog.
 *
 * @module domains/party/components/RoomRules/RoomRules
 * @remarks Every press applies at once, for everybody in the room.
 */
import { LevelLegend } from '@party/components/LevelPicker'
import { PermissionTable } from '@party/components/PermissionTable'
import { Segmented } from '@party/components/Segmented'
import { LISTENER_PRESETS, matchPreset } from '@party/policies/presets'
import { RULES_HASH, RULES_MODAL_ID } from '@party/components/RoomHeader'
import { setRoleLevels, usePartySession } from '@party/session'
import { useEffect } from 'react'

const PRESETS = LISTENER_PRESETS.map(({ id, title }) => ({
  value: id,
  label: title,
}))

export function RoomRules() {
  useEffect(() => {
    if (location.hash !== RULES_HASH) return
    history.replaceState(history.state, '', location.pathname)
    document.querySelector<HTMLDialogElement>(`#${RULES_MODAL_ID}`)?.showModal()
  }, [])
  const levels = usePartySession((state) => state.rolePermissions)
  const current = matchPreset(levels.listener)
  const preset = LISTENER_PRESETS.find(({ id }) => id === current)
  return (
    <div className="bg-surface-raised border-border-strong rounded-editorial shadow-hard mr-1 mb-1 flex flex-col gap-4 border-2 p-5 sm:p-7">
      <div className="flex flex-col gap-2">
        <p className="kicker">Room permissions</p>
        <h2 className="font-heading text-22 leading-tight font-bold uppercase sm:text-28">
          Who can do what
        </h2>
        <p className="text-on-surface-muted text-sm">
          The host can always do everything. Changes apply right away, and what
          you set for one person stays.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <p aria-hidden="true" className="plate-label">
          Listeners can
        </p>
        <Segmented
          name="room-preset"
          label="Listeners can"
          options={PRESETS}
          value={current}
          onChange={(id) =>
            void setRoleLevels({
              listener: LISTENER_PRESETS.find((entry) => entry.id === id)
                ?.levels,
            })
          }
        />
        <p className="text-on-surface-muted text-13">
          {preset?.hint ?? 'Your own mix.'}
        </p>
      </div>
      <LevelLegend />
      <PermissionTable
        levels={levels}
        onChange={(role, name, level) =>
          void setRoleLevels({ [role]: { [name]: level } })
        }
      />
      <button
        type="button"
        data-modal-close
        className="button-primary min-h-11 self-end"
      >
        Done
      </button>
    </div>
  )
}

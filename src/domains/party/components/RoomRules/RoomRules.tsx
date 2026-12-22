/**
 * RoomRules — content of the host's permissions dialog.
 *
 * @module domains/party/components/RoomRules/RoomRules
 * @remarks
 * Every press applies at once, for everybody in the room. A phone gets one
 * role at a time in a sheet.
 */
import { useMediaQuery } from '@hooks/use-media-query'
import { LevelLegend } from '@party/components/LevelPicker'
import { PermissionTable, RoleLevels } from '@party/components/PermissionTable'
import { RULES_HASH, RULES_MODAL_ID } from '@party/components/RoomHeader'
import { Segmented } from '@party/components/Segmented'
import { LISTENER_PRESETS, matchPreset } from '@party/policies/presets'
import { setRoleLevels, usePartySession } from '@party/session'
import { IconX } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { PresetCards } from './PresetCards'

const ROLES = [
  { value: 'dj', label: 'DJ' },
  { value: 'listener', label: 'Listener' },
] as const

export function RoomRules() {
  useEffect(() => {
    if (location.hash !== RULES_HASH) return
    history.replaceState(history.state, '', location.pathname)
    document.querySelector<HTMLDialogElement>(`#${RULES_MODAL_ID}`)?.showModal()
  }, [])
  const isPhone = useMediaQuery('(max-width: 767px)')
  const [role, setRole] = useState<'dj' | 'listener'>('listener')
  const levels = usePartySession((state) => state.rolePermissions)
  return (
    <div className="bg-surface-raised border-border-strong md:rounded-editorial md:shadow-hard flex flex-col border-t-2 px-4 pt-2.5 pb-5 max-md:gap-3 md:mr-1 md:mb-1 md:border-2 md:px-7 md:pt-6 md:pb-6.5">
      <span
        aria-hidden="true"
        className="bg-neutral-500 mx-auto h-[3px] w-8 md:hidden"
      />
      <div className="flex items-start justify-between gap-4 md:mb-5">
        <div className="flex flex-col gap-2">
          <p className="kicker">Room permissions</p>
          <h2 className="font-heading text-xl leading-tight font-bold uppercase md:text-28">
            Who can do what
          </h2>
        </div>
        <button
          type="button"
          data-modal-close
          aria-label="Close"
          className="hover:text-on-surface focus-visible:outline-focus rounded-editorial grid size-11 shrink-0 cursor-pointer place-items-center focus-visible:outline-2 max-md:hidden"
        >
          <IconX aria-hidden="true" className="size-5" />
        </button>
      </div>
      {isPhone ? (
        <>
          <Segmented
            name="rules-role"
            label="Role"
            options={ROLES}
            value={role}
            onChange={setRole}
          />
          <LevelLegend />
          <RoleLevels
            label={role}
            levels={levels[role]}
            onChange={(name, level) =>
              void setRoleLevels({ [role]: { [name]: level } })
            }
          />
        </>
      ) : (
        <>
          <PresetCards
            current={matchPreset(levels.listener)}
            onChange={(id) =>
              void setRoleLevels({
                listener: LISTENER_PRESETS.find((entry) => entry.id === id)
                  ?.levels,
              })
            }
          />
          <div className="mt-3.5">
            <LevelLegend />
          </div>
          <PermissionTable
            levels={levels}
            onChange={(of, name, level) =>
              void setRoleLevels({ [of]: { [name]: level } })
            }
          />
        </>
      )}
      <div className="border-border flex items-center gap-4 max-md:flex-col max-md:items-stretch md:mt-1 md:border-t md:pt-4.5">
        <p className="text-on-surface-muted flex-1 text-13">
          <span className="md:hidden">
            You can still set up each person on their own.
          </span>
          <span className="max-md:hidden">
            Applies right away. People you set up one by one keep their own
            permissions. Roles, removing people and closing the room stay with
            the host.
          </span>
        </p>
        <button
          type="button"
          data-modal-close
          className="button-primary min-h-11"
        >
          Done
        </button>
      </div>
    </div>
  )
}

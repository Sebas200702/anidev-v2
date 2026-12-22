/**
 * WhatYouCanDo — what a person may do here, what they have to ask for and
 * what is off.
 *
 * @module domains/party/components/RoomQueue/WhatYouCanDo
 */
import { LEVEL_ICONS } from '@party/components/LevelPicker/icons'
import { PARTY_PERMISSIONS, PERMISSION_LEVELS } from '@party/constants'
import type { PartyPermissionLevel, PartyPermissionLevels } from '@party/types'
import { PERMISSION_COPY } from '@party/utils/permission-copy'
import { IconChevronDown } from '@tabler/icons-react'

const TONES: Record<PartyPermissionLevel, string> = {
  allow: 'text-on-surface',
  ask: 'text-editorial-ink',
  block: 'text-on-surface-subtle',
}
const SAYS: Record<PartyPermissionLevel, string> = {
  allow: '',
  ask: ', if they say yes',
  block: '',
}

export function WhatYouCanDo({
  levels,
}: Readonly<{ levels: PartyPermissionLevels }>) {
  return (
    <details
      open
      className="group/can border-border rounded-editorial shrink-0 border border-dashed px-3 pb-2"
    >
      <summary className="plate-label focus-visible:outline-focus flex min-h-10 cursor-pointer list-none items-center justify-between focus-visible:outline-2">
        What you can do
        <IconChevronDown
          aria-hidden="true"
          className="size-4 transition-transform group-open/can:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <ul className="flex flex-col gap-1.5 pb-1 text-13">
        {PERMISSION_LEVELS.flatMap((level) => {
          const LevelIcon = LEVEL_ICONS[level]
          return PARTY_PERMISSIONS.filter((name) => levels[name] === level).map(
            (name) => (
              <li
                key={name}
                className={`flex items-center gap-2 ${TONES[level]}`}
              >
                <LevelIcon aria-hidden="true" className="size-4 shrink-0" />
                <span>
                  {level === 'block' ? (
                    <span className="sr-only">Not </span>
                  ) : null}
                  {PERMISSION_COPY[name].title}
                  {SAYS[level]}
                </span>
              </li>
            )
          )
        })}
      </ul>
    </details>
  )
}

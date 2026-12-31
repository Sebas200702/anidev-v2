/**
 * WhatYouCanDo — what a person may do here, what they have to ask for and
 * what is off; or, when they only follow along, who has the controls.
 *
 * @module domains/party/components/RoomQueue/WhatYouCanDo
 */
import { LEVEL_ICONS } from '@party/components/LevelPicker/icons'
import { AvatarStack, type PartyFace } from '@party/components/PartyAvatar'
import { PARTY_PERMISSIONS, PERMISSION_LEVELS } from '@party/constants'
import type { PartyPermissionLevel, PartyPermissionLevels } from '@party/types'
import { joinNames } from '@party/utils/join-names'
import { PERMISSION_COPY } from '@party/utils/permission-copy'
import { clientText } from '@shared/i18n/translate/client'

const TONES: Record<PartyPermissionLevel, string> = {
  allow: 'text-on-surface [&_svg]:text-editorial-ink',
  ask: 'text-brand-200 [&_svg]:text-editorial-ink',
  block: 'text-on-surface-subtle',
}
const BOX =
  'border-border-strong rounded-editorial shrink-0 border border-dashed p-3'

export interface WhatYouCanDoProps {
  levels: PartyPermissionLevels
  /** Whoever runs the room. */
  runners?: readonly PartyFace[]
}

export function WhatYouCanDo({
  levels,
  runners = [],
}: Readonly<WhatYouCanDoProps>) {
  const { add, ...rest } = levels
  const isFollowing = Object.values(rest).every((level) => level === 'block')
  if (isFollowing && runners.length > 0)
    return (
      <div className={`${BOX} flex items-center gap-3`}>
        <AvatarStack people={runners} max={3} />
        <p className="text-on-surface-muted text-13">
          <b className="text-on-surface">
            {clientText(
              runners.length === 1
                ? '{names} has the controls.'
                : '{names} have the controls.',
              { names: joinNames(runners.map(({ name }) => name)) }
            )}
          </b>
          {add === 'allow' ? ` ${clientText('You can add to the queue.')}` : ''}
          {add === 'ask'
            ? ` ${clientText('You can ask to add to the queue.')}`
            : ''}{' '}
          {clientText('Volume, subtitles and quality are yours.')}
        </p>
      </div>
    )
  return (
    <div className={BOX}>
      <p className="plate-label text-10 mb-2">
        {clientText('What you can do')}
      </p>
      <ul className="text-13 flex flex-col gap-1">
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
                    <span className="sr-only">{clientText('Not ')}</span>
                  ) : null}
                  {clientText(PERMISSION_COPY[name].title)}
                  {level === 'ask' ? clientText(', if they say yes') : ''}
                </span>
              </li>
            )
          )
        })}
      </ul>
    </div>
  )
}

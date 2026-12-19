/**
 * OptionGroup — a titled radio group of a detail view, with an optional
 * note above (warning tone) and caption below.
 *
 * @module domains/player/components/SettingsAside/trees/OptionGroup
 * @remarks The title is a brand kicker with the group's icon; the options
 * sit in a bordered card so each group reads as one block.
 */
import { IconAlertTriangle, type Icon } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { GroupKicker } from '@player/components/SettingsAside/GroupKicker'

export function OptionGroup({
  title,
  icon,
  note,
  caption,
  isRadioGroup = true,
  children,
}: Readonly<{
  title: string
  icon?: Icon
  note?: string
  caption?: string
  /** `false` for a group of switches and segments, not one choice. */
  isRadioGroup?: boolean
  children: ReactNode
}>) {
  return (
    <div
      {...{ role: isRadioGroup ? 'radiogroup' : 'group', 'aria-label': title }}
      className="flex flex-col gap-1"
    >
      <GroupKicker title={title} icon={icon} />
      {note ? (
        <p className="border-warning/50 bg-warning/10 text-warning flex items-start gap-2 rounded-editorial border mx-2 p-2 text-[11px]">
          <IconAlertTriangle
            aria-hidden="true"
            className="mt-px size-4 shrink-0"
          />
          {note}
        </p>
      ) : null}
      <div className="flex flex-col">{children}</div>
      {caption ? (
        <p className="px-2 text-[11px] leading-snug text-neutral-400">
          {caption}
        </p>
      ) : null}
    </div>
  )
}

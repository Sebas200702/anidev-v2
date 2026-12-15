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
import { GroupKicker } from '../GroupKicker'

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
      className="flex flex-col gap-2"
    >
      <GroupKicker title={title} icon={icon} />
      {note ? (
        <p className="border-warning/50 bg-warning/10 text-warning flex items-start gap-2 rounded-editorial border p-2.5 text-xs">
          <IconAlertTriangle
            aria-hidden="true"
            className="mt-px size-4 shrink-0"
          />
          {note}
        </p>
      ) : null}
      <div className="bg-surface/40 flex flex-col gap-1 rounded-editorial border border-border p-1.5">
        {children}
      </div>
      {caption ? (
        <p className="px-1 text-xs leading-relaxed text-neutral-400">
          {caption}
        </p>
      ) : null}
    </div>
  )
}

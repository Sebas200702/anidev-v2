/**
 * GroupKicker — the quiet label over a group of a settings level.
 *
 * @module domains/player/components/SettingsAside/GroupKicker
 */
import type { Icon } from '@tabler/icons-react'

export function GroupKicker({
  title,
  icon: KickerIcon,
}: Readonly<{ title: string; icon?: Icon }>) {
  return (
    <h3 className="font-label flex items-center gap-1.5 px-2 pt-1 text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
      {KickerIcon ? (
        <KickerIcon aria-hidden="true" className="size-3.5" strokeWidth={2} />
      ) : null}
      {title}
    </h3>
  )
}

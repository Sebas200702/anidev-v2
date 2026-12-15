/**
 * GroupKicker — the brand kicker over a group of the settings aside.
 *
 * @module domains/player/components/SettingsAside/GroupKicker
 */
import type { Icon } from '@tabler/icons-react'

export function GroupKicker({
  title,
  icon: KickerIcon,
}: Readonly<{ title: string; icon?: Icon }>) {
  return (
    <h3 className="font-label text-brand-300 flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase">
      <span aria-hidden="true" className="bg-brand-300 h-0.5 w-4" />
      {KickerIcon ? (
        <KickerIcon aria-hidden="true" className="size-3.5" strokeWidth={2} />
      ) : null}
      {title}
    </h3>
  )
}

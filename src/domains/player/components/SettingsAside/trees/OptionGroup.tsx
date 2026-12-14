/**
 * OptionGroup — a titled radio group of a detail view, with an optional
 * note above (warning tone) and caption below.
 *
 * @module domains/player/components/SettingsAside/trees/OptionGroup
 */
import type { ReactNode } from 'react'

export function OptionGroup({
  title,
  note,
  caption,
  children,
}: Readonly<{
  title: string
  note?: string
  caption?: string
  children: ReactNode
}>) {
  return (
    <div role="radiogroup" aria-label={title} className="flex flex-col gap-1">
      {note ? (
        <p className="rounded-editorial border border-warning/40 p-2 text-xs text-warning">
          {note}
        </p>
      ) : null}
      <h3 className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
        {title}
      </h3>
      {children}
      {caption ? (
        <p className="pt-1 text-xs text-neutral-400">{caption}</p>
      ) : null}
    </div>
  )
}

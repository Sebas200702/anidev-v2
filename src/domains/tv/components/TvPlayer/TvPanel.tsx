/**
 * TvPanel — audio, subtitles, quality and speed, a column each.
 *
 * @module domains/tv/components/TvPlayer/TvPanel
 * @remarks
 * Left and right change column and land on its current choice; the video keeps
 * playing above, so a change is seen at once.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { PanelColumn, PanelOption } from '@tv/player/panel-model'
import { IconCheck } from '@tabler/icons-react'

function Option({ option }: Readonly<{ option: PanelOption }>) {
  const { label, isChecked, isEnabled, reason, onPick } = option
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChecked}
      disabled={!isEnabled && !isChecked}
      onClick={onPick}
      className="rounded-editorial focus:text-surface text-15 flex min-h-9 w-full cursor-pointer items-center gap-2 px-2 py-1 text-left text-neutral-200 focus:bg-neutral-50 disabled:opacity-50"
    >
      <IconCheck
        aria-hidden="true"
        className={`size-4 shrink-0 ${isChecked ? '' : 'invisible'}`}
      />
      <span className="min-w-0">
        <span className="block truncate">{label}</span>
        {reason ? <span className="block text-11">{reason}</span> : null}
      </span>
    </button>
  )
}

export function TvPanel({ columns }: Readonly<{ columns: PanelColumn[] }>) {
  return (
    <section
      aria-label={clientText('Playback settings')}
      data-tv-trap
      className="bg-surface/95 border-border pointer-events-auto absolute inset-x-0 bottom-0 grid grid-cols-4 gap-6 border-t px-(--tv-safe-x) pt-5 pb-(--tv-safe-y)"
    >
      {columns.map(({ id, title, options }) => (
        <div key={id} className="min-w-0">
          <h2 className="font-label text-on-surface-muted px-4 pb-1 text-xs tracking-[0.12em] uppercase">
            {title}
          </h2>
          <div
            role="radiogroup"
            aria-label={title}
            data-tv-zone="column"
            className="no-scrollbar flex h-56 flex-col gap-1 overflow-y-auto p-2"
          >
            {options.map((option) => (
              <Option key={option.id} option={option} />
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

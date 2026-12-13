/**
 * SubtitleStylePanelView — the «Estilo de subtítulos» drawer, presentational.
 *
 * @module domains/player/components/SubtitleStylePanel/SubtitleStylePanelView
 * @remarks
 * FIG. 19: a 300 px drawer on the right of the video with font, size, text
 * colour, background, outline and vertical position. The live preview is the
 * real subtitle overlay behind it, so this view holds controls only.
 */
import type { SubtitleStyle } from '@player/types'
import { IconX } from '@tabler/icons-react'
import { SubtitleStyleFields } from './SubtitleStyleFields'

/** Props of {@link SubtitleStylePanelView}. */
export interface SubtitleStylePanelViewProps {
  style: SubtitleStyle
  onChange: (change: Partial<SubtitleStyle>) => void
  onReset: () => void
  onClose: () => void
}

/** Controls of the subtitle style. */
export function SubtitleStylePanelView({
  style,
  onChange,
  onReset,
  onClose,
}: SubtitleStylePanelViewProps) {
  return (
    <aside
      aria-label="Estilo de subtítulos"
      data-subtitle-style-panel
      className="bg-surface-raised pointer-events-auto absolute inset-y-0 right-0 z-30 flex w-[300px] max-w-full flex-col gap-3.5 overflow-y-auto border-l-2 border-neutral-700 p-3.5"
    >
      <div className="flex items-center gap-2">
        <h4 className="font-label flex-1 text-sm font-bold tracking-[0.14em] text-neutral-50 uppercase">
          Estilo de subtítulos
        </h4>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="focus-visible:outline-focus cursor-pointer text-neutral-300 hover:text-neutral-50 focus-visible:outline-2"
        >
          <IconX aria-hidden="true" className="size-[18px]" />
        </button>
      </div>
      <SubtitleStyleFields style={style} onChange={onChange} />
      <div className="mt-auto flex gap-2">
        <button
          type="button"
          onClick={onReset}
          className="button-ghost focus-visible:outline-focus h-9 cursor-pointer px-3 text-xs focus-visible:outline-2"
        >
          Restablecer
        </button>
        <button
          type="button"
          onClick={onClose}
          className="button-primary focus-visible:outline-focus h-9 flex-1 cursor-pointer text-xs focus-visible:outline-2"
        >
          Listo
        </button>
      </div>
    </aside>
  )
}

/**
 * CastStageView — what the picture area shows while a TV plays the media.
 *
 * @module domains/player/components/CastStage/CastStageView
 * @remarks
 * FIG. 18 of the mockups: the artwork stays behind a dark scrim (the media
 * layer draws it), the local video is not shown, and the copy names the TV.
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconCast, IconX } from '@tabler/icons-react'

/** Props of {@link CastStageView}. */
export interface CastStageViewProps {
  /** "Playing on <device>". */
  label: string
  onStop: () => void
}

/** Scrim with the destination and the way back. */
export function CastStageView({ label, onStop }: Readonly<CastStageViewProps>) {
  return (
    <div
      data-cast-stage
      className="bg-surface/85 pointer-events-auto absolute inset-0 grid place-items-center backdrop-blur-sm"
    >
      <div className="flex max-w-sm flex-col items-center gap-3 px-4 text-center group-data-[mode=mini]/layer:gap-1.5">
        <IconCast
          aria-hidden="true"
          strokeWidth={1.75}
          className="text-editorial-ink size-14 group-data-[mode=mini]/layer:size-7"
        />
        <output className="font-label group-data-[mode=mini]/layer:text-11 block text-lg tracking-[0.12em] text-neutral-50 uppercase">
          {label}
        </output>
        <p className="text-sm text-neutral-300 group-data-[mode=mini]/layer:hidden">
          {clientText(
            'Change audio, subtitles and quality in Settings. Image filters are off while you cast.'
          )}
        </p>
        <button
          type="button"
          onClick={onStop}
          className="font-label focus-visible:outline-focus rounded-editorial text-11 inline-flex h-9 cursor-pointer items-center gap-2 border-2 border-neutral-500 px-3 tracking-[0.16em] text-neutral-50 uppercase transition-colors group-data-[mode=mini]/layer:hidden hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <IconX aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {clientText('Stop casting')}
        </button>
      </div>
    </div>
  )
}

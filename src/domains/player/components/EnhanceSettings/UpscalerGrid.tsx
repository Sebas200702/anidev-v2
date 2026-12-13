/**
 * UpscalerGrid — the six upscaler cards of the image settings.
 *
 * @module domains/player/components/EnhanceSettings/UpscalerGrid
 * @remarks
 * Unavailable cards stay visible, say why in plain words and cannot be
 * picked (FIG. 17).
 */
import { UNAVAILABLE_COPY } from '@player/filters/constants'
import type { FilterCapabilities, UpscalerId } from '@player/filters/types'
import { UPSCALER_CARDS } from './constants'

/** Props of {@link UpscalerGrid}. */
export interface UpscalerGridProps {
  value: UpscalerId
  /** `null` before the device was checked. */
  caps: FilterCapabilities | null
  onChange: (upscaler: UpscalerId) => void
}

/** Radio cards. */
export function UpscalerGrid({
  value,
  caps,
  onChange,
}: Readonly<UpscalerGridProps>) {
  return (
    <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0 sm:grid-cols-2">
      <legend className="sr-only">Upscaler</legend>
      {UPSCALER_CARDS.map((card) => {
        const option = caps?.upscalers[card.id]
        const isBlocked = card.id !== 'off' && !option?.available
        const hint = isBlocked
          ? UNAVAILABLE_COPY[option?.reason ?? 'unsupported-device']
          : card.hint
        return (
          <button
            key={card.id}
            type="button"
            aria-pressed={value === card.id}
            disabled={isBlocked}
            onClick={() => onChange(card.id)}
            className="focus-visible:outline-focus rounded-editorial aria-pressed:border-brand-300 aria-pressed:bg-brand-950 flex cursor-pointer flex-col items-start gap-1 border-2 border-neutral-600 p-3 text-left hover:border-neutral-300 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span className="font-label text-xs tracking-[0.14em] text-neutral-50 uppercase">
              {card.name}
            </span>
            <span className="text-xs text-neutral-300">{hint}</span>
            <span className="font-label text-[10px] tracking-[0.18em] text-neutral-400 uppercase">
              {isBlocked ? 'Unavailable' : card.cost}
            </span>
          </button>
        )
      })}
    </fieldset>
  )
}

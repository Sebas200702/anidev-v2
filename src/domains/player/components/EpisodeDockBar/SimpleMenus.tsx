/**
 * Quality and speed menu contents of the episode tickets.
 *
 * @module domains/player/components/EpisodeDockBar/SimpleMenus
 */
import { MENU_HEADING_CLASS, MenuItem } from '@player/components/TicketMenu'
import { PLAYBACK_RATES } from '@player/constants'
import type { QualityPref } from '@player/types'

const REMEMBER_LABEL: Record<QualityPref['mode'], string> = {
  auto: 'Auto',
  max: 'Max',
  fixed: 'Fixed',
}

/** Props of {@link QualityMenuContent}. */
export interface QualityMenuProps {
  heights: readonly number[]
  quality: 'auto' | number
  onSelect: (quality: 'auto' | number) => void
  /** Quality kept for the next episodes; the strip is hidden without it. */
  remembered?: QualityPref['mode']
  onRemember?: (mode: QualityPref['mode']) => void
}

/** Auto plus every available quality, highest first. */
export function QualityMenuContent({
  heights,
  quality,
  onSelect,
  remembered,
  onRemember,
}: Readonly<QualityMenuProps>) {
  return (
    <>
      <p className={MENU_HEADING_CLASS}>Quality</p>
      <MenuItem
        isChecked={quality === 'auto'}
        onSelect={() => onSelect('auto')}
      >
        Automatic
      </MenuItem>
      {heights.map((height) => (
        <MenuItem
          key={height}
          isChecked={quality === height}
          onSelect={() => onSelect(height)}
        >
          {height}p
        </MenuItem>
      ))}
      <p className="font-body px-4 pt-1 text-[11px] leading-snug text-neutral-400">
        If you pick a quality this video does not have, we use the closest one
        without interrupting playback.
      </p>
      {remembered && onRemember ? (
        <>
          <p className={MENU_HEADING_CLASS}>Remember my choice</p>
          <fieldset className="m-0 mx-4 flex min-w-0 divide-x divide-neutral-600 border border-neutral-600 p-0">
            <legend className="sr-only">Remember my choice</legend>
            {(Object.keys(REMEMBER_LABEL) as QualityPref['mode'][]).map(
              (mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={remembered === mode}
                  onClick={() => onRemember(mode)}
                  className="font-label focus-visible:outline-focus aria-pressed:border-brand-300 h-8 flex-1 cursor-pointer border-b-2 border-transparent text-[11px] tracking-[0.14em] text-neutral-400 uppercase focus-visible:outline-2 aria-pressed:text-neutral-50"
                >
                  {REMEMBER_LABEL[mode]}
                </button>
              )
            )}
          </fieldset>
        </>
      ) : null}
    </>
  )
}

/** Props of {@link RateMenuContent}. */
export interface RateMenuProps {
  rate: number
  onSelect: (rate: number) => void
}

/** Speeds from 0.25x to 2x. */
export function RateMenuContent({ rate, onSelect }: Readonly<RateMenuProps>) {
  return (
    <>
      {PLAYBACK_RATES.map((option) => (
        <MenuItem
          key={option}
          isChecked={rate === option}
          onSelect={() => onSelect(option)}
        >
          {option}×
        </MenuItem>
      ))}
    </>
  )
}

/**
 * Quality and speed menu contents of the episode tickets.
 *
 * @module domains/player/components/EpisodeDockBar/SimpleMenus
 */
import { MenuItem } from '@player/components/TicketMenu'
import { PLAYBACK_RATES } from '@player/constants'

/** Props of {@link QualityMenuContent}. */
export interface QualityMenuProps {
  heights: readonly number[]
  quality: 'auto' | number
  onSelect: (quality: 'auto' | number) => void
}

/** Auto plus every available quality, highest first. */
export function QualityMenuContent({
  heights,
  quality,
  onSelect,
}: QualityMenuProps) {
  return (
    <>
      <MenuItem
        isChecked={quality === 'auto'}
        onSelect={() => onSelect('auto')}
      >
        Auto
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
    </>
  )
}

/** Props of {@link RateMenuContent}. */
export interface RateMenuProps {
  rate: number
  onSelect: (rate: number) => void
}

/** Speeds from 0.25x to 2x. */
export function RateMenuContent({ rate, onSelect }: RateMenuProps) {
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

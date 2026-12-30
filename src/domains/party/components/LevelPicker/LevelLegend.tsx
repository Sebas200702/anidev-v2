/**
 * LevelLegend — what the three icons of the pickers mean.
 *
 * @module domains/party/components/LevelPicker/LevelLegend
 */
import { PERMISSION_LEVELS } from '@party/constants'
import { LEVEL_COPY } from '@party/utils/permission-copy'
import { LEVEL_ICONS } from './icons'
import { clientText } from '@shared/i18n/translate/client'

export function LevelLegend() {
  return (
    <p
      aria-hidden="true"
      className="text-on-surface-muted flex flex-wrap gap-x-4 gap-y-1 text-xs"
    >
      {PERMISSION_LEVELS.map((level) => {
        const LevelIcon = LEVEL_ICONS[level]
        return (
          <span key={level} className="inline-flex items-center gap-1.5">
            <LevelIcon className="text-editorial-ink size-4" />
            {clientText(LEVEL_COPY[level])}
          </span>
        )
      })}
    </p>
  )
}

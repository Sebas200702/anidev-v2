/**
 * Value labels shared by the settings trees.
 *
 * @module domains/player/components/SettingsAside/trees/labels
 */
import { clientText } from '@shared/i18n/translate/client'
import type { SettingsRowSpec } from '@player/components/SettingsAside/types'
import { localizeNumber } from '@shared/i18n/format/number'
import { pageLocale } from '@shared/i18n/client'

/** `1080` → `1080p`. */
export const heightLabel = (height: number): string => `${height}p`

/** Quality row value: `Auto` or the pinned height. */
export const qualityValue = (quality: 'auto' | number): string =>
  quality === 'auto' ? clientText('Auto') : heightLabel(quality)

/** Speed row value: `1× · Normal`, or the rate. */
export const rateValue = (rate: number): string =>
  rate === 1 ? '1× · Normal' : localizeNumber(pageLocale(), `${rate}×`)

/** Short code of a language tag for the meta line: `es-419` → `ES`. */
export const languageCode = (language: string): string =>
  (language.split('-')[0] ?? language).toUpperCase()

/** A root row spec, compactly. */
export const row = (
  id: string,
  icon: SettingsRowSpec['icon'],
  label: string,
  value: string,
  extra: Pick<SettingsRowSpec, 'isActive' | 'isDashed'> = {}
): SettingsRowSpec => ({ id, icon, label, value, ...extra })

/**
 * Visual settings of the reader: background, margins, brightness, night.
 *
 * @module domains/player/utils/manga-visual/util
 */

/** Reader background. */
export type ReaderBackground = 'black' | 'white' | 'sepia'

/** Persisted visual settings. */
export interface VisualSettings {
  background: ReaderBackground
  /** Trim the blank margin of every page. */
  cropMargins: boolean
  /** 60-120, percent. */
  brightness: number
  /** Warm, dimmer filter for reading at night. */
  nightFilter: boolean
}

/** Visual settings when nothing is stored. */
export const DEFAULT_VISUAL: VisualSettings = {
  background: 'black',
  cropMargins: false,
  brightness: 100,
  nightFilter: false,
}

/** Brightness limits, percent. */
export const BRIGHTNESS_RANGE = { min: 60, max: 120 } as const

const BACKGROUNDS: readonly ReaderBackground[] = ['black', 'white', 'sepia']

/** CSS `filter` for the page images; `none` when nothing changes. */
export const buildVisualFilter = (settings: VisualSettings): string => {
  const parts: string[] = []
  if (settings.brightness !== 100) {
    parts.push(`brightness(${settings.brightness / 100})`)
  }
  if (settings.nightFilter) parts.push('sepia(0.45)', 'saturate(0.9)')
  return parts.length > 0 ? parts.join(' ') : 'none'
}

const toRecord = (raw: string | null | undefined): Record<string, unknown> => {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

/** Parses stored settings, defaulting and clamping anything invalid. */
export const parseVisual = (raw: string | null | undefined): VisualSettings => {
  const value = toRecord(raw)
  const brightness =
    typeof value.brightness === 'number' && Number.isFinite(value.brightness)
      ? Math.min(
          BRIGHTNESS_RANGE.max,
          Math.max(BRIGHTNESS_RANGE.min, Math.round(value.brightness))
        )
      : DEFAULT_VISUAL.brightness
  return {
    background: BACKGROUNDS.includes(value.background as ReaderBackground)
      ? (value.background as ReaderBackground)
      : DEFAULT_VISUAL.background,
    cropMargins: value.cropMargins === true,
    brightness,
    nightFilter: value.nightFilter === true,
  }
}

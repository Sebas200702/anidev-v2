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
  /** How much each page is enlarged to push its margin out of view. */
  cropStrength: CropStrength
  /** Warm, dimmer filter for reading at night. */
  nightFilter: boolean
  /** Warmth of the night filter, percent. */
  nightIntensity: number
}

/** How hard the margins are trimmed. */
export type CropStrength = 'soft' | 'auto' | 'strong'

/** Visual settings when nothing is stored. */
export const DEFAULT_VISUAL: VisualSettings = {
  background: 'black',
  cropMargins: false,
  brightness: 100,
  cropStrength: 'auto',
  nightFilter: false,
  nightIntensity: 45,
}

/** Night intensity limits, percent. */
export const NIGHT_RANGE = { min: 10, max: 100 } as const

/** Page enlargement of each crop strength. */
const CROP_SCALES: Record<CropStrength, number> = {
  soft: 1.04,
  auto: 1.08,
  strong: 1.14,
}

/** Crop strengths in the order the settings offer them. */
export const CROP_STRENGTHS: readonly CropStrength[] = [
  'soft',
  'auto',
  'strong',
]

/** Scale applied to a page so its margin leaves the frame; 1 when off. */
export const buildCropScale = (settings: VisualSettings): number =>
  settings.cropMargins ? CROP_SCALES[settings.cropStrength] : 1

/** Brightness limits, percent. */
export const BRIGHTNESS_RANGE = { min: 60, max: 120 } as const

const BACKGROUNDS: ReadonlySet<string> = new Set<ReaderBackground>([
  'black',
  'white',
  'sepia',
])

/** CSS `filter` for the page images; `none` when nothing changes. */
export const buildVisualFilter = (settings: VisualSettings): string => {
  const parts: string[] = []
  if (settings.brightness !== 100) {
    parts.push(`brightness(${settings.brightness / 100})`)
  }
  if (settings.nightFilter) {
    parts.push(`sepia(${settings.nightIntensity / 100})`, 'saturate(0.9)')
  }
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
  const nightIntensity =
    typeof value.nightIntensity === 'number' &&
    Number.isFinite(value.nightIntensity)
      ? Math.min(
          NIGHT_RANGE.max,
          Math.max(NIGHT_RANGE.min, Math.round(value.nightIntensity))
        )
      : DEFAULT_VISUAL.nightIntensity
  return {
    background: BACKGROUNDS.has(value.background as ReaderBackground)
      ? (value.background as ReaderBackground)
      : DEFAULT_VISUAL.background,
    cropMargins: value.cropMargins === true,
    brightness,
    cropStrength:
      CROP_STRENGTHS.find((item) => item === value.cropStrength) ??
      DEFAULT_VISUAL.cropStrength,
    nightFilter: value.nightFilter === true,
    nightIntensity,
  }
}

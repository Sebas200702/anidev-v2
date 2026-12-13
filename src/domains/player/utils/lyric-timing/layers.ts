/**
 * Language layers of a lyric line: original, romaji and N translations.
 *
 * @module domains/player/utils/lyric-timing/layers
 * @remarks
 * A layer is `original`, `romaji` or a language code (`es`, `zh`). Each line
 * carries `romaji` and its translations in `tr`; the toggles are enabled
 * strictly by what the lines (or the on-demand list) actually provide.
 */
import type { LyricLine } from './types'

/** `original`, `romaji` or a language code. */
export type LyricLayer = string

/** Base layers, drawn first. */
export const BASE_LAYERS = ['original', 'romaji'] as const

/** Translation toggles always listed, in this order, before other codes. */
export const PINNED_LANGUAGES = ['es', 'en'] as const

/** Whether `value` is a layer id the store may keep. */
export const isLayerId = (value: unknown): value is LyricLayer =>
  typeof value === 'string' && /^(original|romaji|[a-z]{2,3})$/.test(value)

const LABELS: Record<string, string> = {
  original: 'Original',
  romaji: 'Romaji',
  es: 'Spanish',
  en: 'English',
  ja: 'Japanese',
  zh: 'Chinese',
  ko: 'Korean',
}

const rank = (layer: LyricLayer): number => {
  const base = (BASE_LAYERS as readonly string[]).indexOf(layer)
  if (base >= 0) return base
  const pinned = (PINNED_LANGUAGES as readonly string[]).indexOf(layer)
  return pinned >= 0 ? BASE_LAYERS.length + pinned : 100
}

/** Layers in drawing order: base, pinned languages, then others by code. */
export const sortLayers = (layers: readonly LyricLayer[]): LyricLayer[] =>
  [...layers].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))

/** Name shown for a layer (`Translation` when the code is unknown). */
export const getLayerLabel = (layer: LyricLayer): string =>
  LABELS[layer] ?? 'Translation'

const getLayerText = (
  line: LyricLine,
  layer: LyricLayer
): string | undefined => {
  if (layer === 'original') return line.text
  if (layer === 'romaji') return line.romaji
  if (layer === 'es' || layer === 'en') return line.tr?.[layer] ?? line[layer]
  return line.tr?.[layer]
}

const getLineCodes = (lines: LyricLine[]): string[] => {
  const codes = new Set<string>()
  for (const line of lines) {
    for (const code of Object.keys(line.tr ?? {})) codes.add(code)
    if (line.es) codes.add('es')
    if (line.en) codes.add('en')
  }
  return [...codes]
}

/** Layers the lines provide; the original is always first. */
export const getAvailableLayers = (lines: LyricLine[]): LyricLayer[] =>
  sortLayers([
    'original',
    ...(lines.some((line) => line.romaji) ? ['romaji'] : []),
    ...getLineCodes(lines),
  ])

/** Texts of `line` for the active layers; the original when none applies. */
export const getLineLayers = (
  line: LyricLine,
  active: readonly LyricLayer[]
): { layer: LyricLayer; text: string }[] => {
  const shown = sortLayers(active).flatMap((layer) => {
    const text = getLayerText(line, layer)
    return text ? [{ layer, text }] : []
  })
  return shown.length > 0 ? shown : [{ layer: 'original', text: line.text }]
}

/** A language the API can serve: already in the lyrics or on request. */
export interface LayerLanguage {
  code: string
  label: string
  state: 'ready' | 'on-demand'
  /** `machine` for provider output; else the lyrics source. */
  source?: string
}

/** Extra facts the lyrics response gives about the layers. */
export interface LayerMeta {
  romajiStatus?: 'ready' | 'partial' | 'latin' | 'unavailable'
  languages?: LayerLanguage[]
  /** Languages being fetched right now. */
  loading?: string[]
}

/** One toggle of the toolbar. */
export interface LayerOption {
  layer: LyricLayer
  label: string
  isEnabled: boolean
  isLoading: boolean
  hint?: string
}

/** Toggles to show, with their availability and the reason when off. */
export const getLayerOptions = (
  lines: LyricLine[],
  meta: LayerMeta
): LayerOption[] => {
  const available = getAvailableLayers(lines)
  const languages = new Map((meta.languages ?? []).map((l) => [l.code, l]))
  const codes = new Set<string>([
    ...BASE_LAYERS,
    ...PINNED_LANGUAGES,
    ...available,
    ...languages.keys(),
  ])
  return sortLayers([...codes]).map((layer) => {
    const language = languages.get(layer)
    const label = language?.label ?? getLayerLabel(layer)
    const isEnabled =
      layer === 'original' ||
      (layer === 'romaji'
        ? available.includes('romaji')
        : available.includes(layer) || language !== undefined)
    let hint: string | undefined
    if (!isEnabled)
      hint =
        layer === 'romaji' && meta.romajiStatus === 'latin'
          ? 'Already in Latin script'
          : `No ${label} lyrics for this song`
    else if (layer === 'romaji' && meta.romajiStatus === 'partial')
      hint = 'Lines with kanji have no romaji'
    return {
      layer,
      label,
      isEnabled,
      isLoading: meta.loading?.includes(layer) ?? false,
      ...(hint ? { hint } : {}),
    }
  })
}
